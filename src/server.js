/**
 * Servidor de Monitoramento SolarSync (Node.js)
 *
 * Serve a interface gráfica responsiva (Notebook e Celular) e sincroniza
 * o estado em tempo real via Server-Sent Events (SSE).
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const { StateStore } = require('./store');
const { buildDashboardView } = require('./engine');
const hardwareAdapter = require('./hardwareAdapter');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Payload muito grande.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function createSolarSyncServer({ store = new StateStore(), port = 3030 } = {}) {
  const sseClients = new Set();

  function getPayload() {
    const activePort = server.address()?.port || port;
    const lanIp = getLanIp();
    const view = buildDashboardView(store.getState());
    return {
      ...view,
      network: {
        localUrl: `http://localhost:${activePort}`,
        lanUrl: lanIp ? `http://${lanIp}:${activePort}` : null
      }
    };
  }

  function broadcast() {
    if (sseClients.size === 0) return;
    const msg = `data: ${JSON.stringify(getPayload())}\n\n`;
    for (const client of sseClients) {
      client.write(msg);
    }
  }

  const clockTimer = setInterval(broadcast, 30_000);
  clockTimer.unref();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    try {
      // Stream de eventos em tempo real (Notebook + Celular sincronizados)
      if (req.method === 'GET' && pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive'
        });
        res.write(`data: ${JSON.stringify(getPayload())}\n\n`);
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
      }

      if (req.method === 'GET' && pathname === '/api/dashboard') {
        return sendJson(res, 200, getPayload());
      }

      if (req.method === 'PATCH' && pathname === '/api/config') {
        const body = await readJsonBody(req);
        store.updateConfig(body);
        const payload = getPayload();
        broadcast();
        return sendJson(res, 200, payload);
      }

      if (req.method === 'POST' && pathname === '/api/config/reset') {
        store.reset();
        const payload = getPayload();
        broadcast();
        return sendJson(res, 200, payload);
      }

      if (req.method === 'POST' && pathname === '/api/appliances') {
        const body = await readJsonBody(req);
        store.addAppliance(body);
        const payload = getPayload();
        broadcast();
        return sendJson(res, 201, payload);
      }

      const toggleMatch = pathname.match(/^\/api\/appliances\/([^/]+)\/toggle$/);
      if (req.method === 'POST' && toggleMatch) {
        const id = decodeURIComponent(toggleMatch[1]);
        const body = await readJsonBody(req);
        const updated = store.toggleAppliance(id, body.ligado);
        if (!updated) return sendJson(res, 404, { error: 'Aparelho não encontrado.' });
        await hardwareAdapter.notifyApplianceState(updated);
        const payload = getPayload();
        broadcast();
        return sendJson(res, 200, payload);
      }

      const itemMatch = pathname.match(/^\/api\/appliances\/([^/]+)$/);
      if (itemMatch && req.method === 'PUT') {
        const id = decodeURIComponent(itemMatch[1]);
        const body = await readJsonBody(req);
        const updated = store.updateAppliance(id, body);
        if (!updated) return sendJson(res, 404, { error: 'Aparelho não encontrado.' });
        const payload = getPayload();
        broadcast();
        return sendJson(res, 200, payload);
      }

      if (itemMatch && req.method === 'DELETE') {
        const id = decodeURIComponent(itemMatch[1]);
        const ok = store.removeAppliance(id);
        if (!ok) return sendJson(res, 404, { error: 'Aparelho não encontrado.' });
        const payload = getPayload();
        broadcast();
        return sendJson(res, 200, payload);
      }

      // Arquivos estáticos do Dashboard Web
      if (req.method === 'GET') {
        const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
        if (!safePath.startsWith(PUBLIC_DIR)) {
          res.writeHead(403);
          return res.end('Acesso negado');
        }
        if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
          const ext = path.extname(safePath).toLowerCase();
          res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Cache-Control': 'no-cache'
          });
          return fs.createReadStream(safePath).pipe(res);
        }
      }

      sendJson(res, 404, { error: 'Rota não encontrada.' });
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Erro na requisição.' });
    }
  });

  return server;
}

if (require.main === module) {
  let port = Number(process.env.PORT) || 3030;
  const server = createSolarSyncServer({ port });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && !process.env.PORT) {
      port += 1;
      server.listen(port, '0.0.0.0');
    } else {
      throw err;
    }
  });

  server.listen(port, '0.0.0.0', () => {
    const boundPort = server.address().port;
    const lanIp = getLanIp();
    console.log('\n====================================================');
    console.log('  SolarSync - Servidor de Monitoramento Ativo');
    console.log(`  Notebook: http://localhost:${boundPort}`);
    if (lanIp) {
      console.log(`  Celular (Wi-Fi): http://${lanIp}:${boundPort}`);
    }
    console.log('====================================================\n');
  });
}

module.exports = { createSolarSyncServer };
