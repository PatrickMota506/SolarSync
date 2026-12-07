const test = require('node:test');
const assert = require('node:assert/strict');

const { createDefaultState } = require('../src/store');
const { geracaoHora, buildDashboardView } = require('../src/engine');
const { createSolarSyncServer } = require('../src/server');

test('Modelo solar mantém equivalência matemática com o cenário padrão C99', () => {
  const state = createDefaultState();
  state.sistema.horaSimulada = 12;

  assert.equal(geracaoHora(state.sistema, 2), 0);
  assert.ok(Math.abs(geracaoHora(state.sistema, 12) - 3.97) < 0.02);

  const view = buildDashboardView(state);
  assert.equal(view.kpis.solarCoveragePct, 78);
  assert.equal(view.kpis.dailyCostHabitBrl, 18.06);
  assert.equal(view.kpis.dailyCostOptimizedBrl, 3.57);
  assert.equal(view.kpis.monthlySavingsBrl, 434.7);
  assert.equal(view.status.level, 'solar');
});

test('API REST permite consultar dashboard e ligar/desligar aparelhos em tempo real', async () => {
  const fakeStore = {
    state: createDefaultState(),
    getState() { return this.state; },
    updateConfig(patch) {
      if (patch.clima !== undefined) this.state.sistema.clima = patch.clima;
      if (patch.horaSimulada !== undefined) this.state.sistema.horaSimulada = patch.horaSimulada;
      return this.state;
    },
    toggleAppliance(id) {
      const ap = this.state.aparelhos.find((a) => a.id === id);
      if (!ap) return null;
      ap.ligado = !ap.ligado;
      return ap;
    }
  };

  const server = createSolarSyncServer({ store: fakeStore, port: 0 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const res1 = await fetch(`${baseUrl}/api/dashboard`);
    assert.equal(res1.status, 200);
    const data1 = await res1.json();
    const baseConsumption = data1.kpis.consumptionNowKw;

    const res2 = await fetch(`${baseUrl}/api/appliances/ap-4/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(res2.status, 200);
    const data2 = await res2.json();
    assert.ok(Math.abs(data2.kpis.consumptionNowKw - (baseConsumption + 1.8)) < 0.02);

    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('SolarSync'));
    assert.ok(html.includes('styles.css'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
