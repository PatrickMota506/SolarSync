/**
 * Persistência local automática do SolarSync Web (data/state.json)
 */

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

function createDefaultState() {
  return {
    sistema: {
      kwp: 5.0,
      eficiencia: 0.8,
      tarifa: 0.9,
      multPonta: 2.0,
      pontaIni: 18,
      pontaFim: 21,
      clima: 0,
      horaSimulada: null
    },
    aparelhos: [
      { id: 'ap-1', nome: 'Geladeira', potenciaW: 150, duracaoH: 24.0, flexivel: false, habitual: -1, ligado: true },
      { id: 'ap-2', nome: 'Iluminação e TV', potenciaW: 550, duracaoH: 5.0, flexivel: false, habitual: -1, ligado: true },
      { id: 'ap-3', nome: 'Máquina de lavar', potenciaW: 500, duracaoH: 1.5, flexivel: true, habitual: 19, ligado: false },
      { id: 'ap-4', nome: 'Secadora de roupas', potenciaW: 1800, duracaoH: 1.0, flexivel: true, habitual: 20, ligado: false },
      { id: 'ap-5', nome: 'Ferro de passar', potenciaW: 1000, duracaoH: 1.0, flexivel: true, habitual: 20, ligado: false },
      { id: 'ap-6', nome: 'Aquecedor de água', potenciaW: 2000, duracaoH: 2.0, flexivel: true, habitual: 18, ligado: false },
      { id: 'ap-7', nome: 'Aspirador de pó', potenciaW: 1000, duracaoH: 0.5, flexivel: true, habitual: 18, ligado: false }
    ]
  };
}

class StateStore {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.sistema && Array.isArray(parsed.aparelhos)) {
          return parsed;
        }
      }
    } catch {
      // Caso o arquivo esteja ausente ou inválido, restaura o estado padrão
    }
    return createDefaultState();
  }

  save() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(this.state, null, 2), 'utf8');
  }

  getState() {
    return this.state;
  }

  reset() {
    this.state = createDefaultState();
    this.save();
    return this.state;
  }

  updateConfig(patch) {
    const s = this.state.sistema;
    if (patch.kwp !== undefined) {
      const v = Number(patch.kwp);
      if (Number.isFinite(v) && v >= 0.1 && v <= 100) s.kwp = v;
    }
    if (patch.eficienciaPct !== undefined) {
      const v = Number(patch.eficienciaPct);
      if (Number.isFinite(v) && v >= 30 && v <= 100) s.eficiencia = v / 100.0;
    }
    if (patch.tarifa !== undefined) {
      const v = Number(patch.tarifa);
      if (Number.isFinite(v) && v >= 0.01 && v <= 20) s.tarifa = v;
    }
    if (patch.multPonta !== undefined) {
      const v = Number(patch.multPonta);
      if (Number.isFinite(v) && v >= 1 && v <= 10) s.multPonta = v;
    }
    if (patch.pontaIni !== undefined && patch.pontaFim !== undefined) {
      const ini = Math.trunc(Number(patch.pontaIni));
      const fim = Math.trunc(Number(patch.pontaFim));
      if (ini >= 0 && ini <= 23 && fim > ini && fim <= 24) {
        s.pontaIni = ini;
        s.pontaFim = fim;
      }
    }
    if (patch.clima !== undefined) {
      const c = Math.trunc(Number(patch.clima));
      if (c >= 0 && c <= 2) s.clima = c;
    }
    if (patch.horaSimulada !== undefined) {
      if (patch.horaSimulada === null || patch.horaSimulada === 'real') {
        s.horaSimulada = null;
      } else {
        const h = Math.trunc(Number(patch.horaSimulada));
        if (h >= 0 && h <= 23) s.horaSimulada = h;
      }
    }
    this.save();
    return this.state;
  }

  toggleAppliance(id, explicitState) {
    const ap = this.state.aparelhos.find((item) => item.id === id);
    if (!ap) return null;
    ap.ligado = typeof explicitState === 'boolean' ? explicitState : !ap.ligado;
    this.save();
    return ap;
  }

  addAppliance(input) {
    if (this.state.aparelhos.length >= 25) {
      throw new Error('Limite máximo de aparelhos atingido.');
    }
    const nome = String(input.nome || '').trim().slice(0, 36);
    const potenciaW = Number(input.potenciaW);
    const duracaoH = Number(input.duracaoH);
    const flexivel = Boolean(input.flexivel);
    const maxStart = Math.max(0, 24 - Math.ceil(duracaoH || 1));
    const habitual = flexivel
      ? Math.min(maxStart, Math.max(0, Math.trunc(Number(input.habitual ?? 19))))
      : -1;

    if (!nome) throw new Error('Informe o nome do aparelho.');
    if (!Number.isFinite(potenciaW) || potenciaW < 1 || potenciaW > 25000) {
      throw new Error('Potência deve estar entre 1 W e 25000 W.');
    }
    if (!Number.isFinite(duracaoH) || duracaoH < 0.1 || duracaoH > 24) {
      throw new Error('Duração deve estar entre 0,1 h e 24 h.');
    }

    const novo = {
      id: `ap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      potenciaW,
      duracaoH,
      flexivel,
      habitual,
      ligado: !flexivel
    };
    this.state.aparelhos.push(novo);
    this.save();
    return novo;
  }

  updateAppliance(id, input) {
    const ap = this.state.aparelhos.find((item) => item.id === id);
    if (!ap) return null;

    if (input.nome !== undefined) {
      const nome = String(input.nome || '').trim().slice(0, 36);
      if (!nome) throw new Error('Informe o nome do aparelho.');
      ap.nome = nome;
    }
    if (input.potenciaW !== undefined) {
      const p = Number(input.potenciaW);
      if (!Number.isFinite(p) || p < 1 || p > 25000) {
        throw new Error('Potência deve estar entre 1 W e 25000 W.');
      }
      ap.potenciaW = p;
    }
    if (input.duracaoH !== undefined) {
      const d = Number(input.duracaoH);
      if (!Number.isFinite(d) || d < 0.1 || d > 24) {
        throw new Error('Duração deve estar entre 0,1 h e 24 h.');
      }
      ap.duracaoH = d;
    }
    if (input.flexivel !== undefined) {
      ap.flexivel = Boolean(input.flexivel);
    }
    if (ap.flexivel) {
      const maxStart = Math.max(0, 24 - Math.ceil(ap.duracaoH));
      const h = input.habitual !== undefined ? Math.trunc(Number(input.habitual)) : ap.habitual;
      ap.habitual = Math.min(maxStart, Math.max(0, h >= 0 ? h : 19));
    } else {
      ap.habitual = -1;
    }

    this.save();
    return ap;
  }

  removeAppliance(id) {
    const idx = this.state.aparelhos.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    this.state.aparelhos.splice(idx, 1);
    this.save();
    return true;
  }
}

module.exports = { StateStore, createDefaultState };
