(() => {
  let latestState = null;

  const els = {
    statusBanner: document.getElementById('statusBanner'),
    statusHeadline: document.getElementById('statusHeadline'),
    statusSubheadline: document.getElementById('statusSubheadline'),
    clockChip: document.getElementById('clockChip'),
    weatherChip: document.getElementById('weatherChip'),
    hourSelect: document.getElementById('hourSelect'),
    kpiGen: document.getElementById('kpiGen'),
    genProgress: document.getElementById('genProgress'),
    kpiGenFoot: document.getElementById('kpiGenFoot'),
    kpiCons: document.getElementById('kpiCons'),
    kpiConsFoot: document.getElementById('kpiConsFoot'),
    kpiCov: document.getElementById('kpiCov'),
    kpiSaveMonth: document.getElementById('kpiSaveMonth'),
    kpiSaveDay: document.getElementById('kpiSaveDay'),
    bestWindowVal: document.getElementById('bestWindowVal'),
    avoidWindowVal: document.getElementById('avoidWindowVal'),
    chartSvg: document.getElementById('dayChart'),
    chartContainer: document.getElementById('chartContainer'),
    chartTooltip: document.getElementById('chartTooltip'),
    applianceList: document.getElementById('applianceList'),
    applianceModal: document.getElementById('applianceModal'),
    applianceForm: document.getElementById('applianceForm'),
    applianceModalTitle: document.getElementById('applianceModalTitle'),
    deleteApplianceBtn: document.getElementById('deleteApplianceBtn'),
    apId: document.getElementById('apId'),
    apNome: document.getElementById('apNome'),
    apPotencia: document.getElementById('apPotencia'),
    apDuracao: document.getElementById('apDuracao'),
    apFlexivel: document.getElementById('apFlexivel'),
    apHabitual: document.getElementById('apHabitual'),
    habitualFieldWrap: document.getElementById('habitualFieldWrap'),
    settingsModal: document.getElementById('settingsModal'),
    settingsForm: document.getElementById('settingsForm'),
    lanUrlText: document.getElementById('lanUrlText'),
    copyLanBtn: document.getElementById('copyLanBtn'),
    cfgKwp: document.getElementById('cfgKwp'),
    cfgTarifa: document.getElementById('cfgTarifa'),
    cfgPontaIni: document.getElementById('cfgPontaIni'),
    cfgPontaFim: document.getElementById('cfgPontaFim'),
    cfgMultPonta: document.getElementById('cfgMultPonta')
  };

  function fmtNum(val, decimals = 2) {
    return Number(val || 0).toFixed(decimals).replace('.', ',');
  }

  function fmtCurrency(val, decimals = 2) {
    return `R$ ${Number(val || 0).toFixed(decimals).replace('.', ',')}`;
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro ao comunicar com o servidor.');
    return data;
  }

  function renderDashboard(data) {
    latestState = data;

    // Status Banner
    els.statusBanner.dataset.level = data.status.level;
    els.statusHeadline.textContent = data.status.headline;
    els.statusSubheadline.textContent = data.status.subheadline;
    els.clockChip.textContent = data.clock.isSimulated
      ? `Simulando ${data.clock.label}`
      : `Agora ${data.clock.label}`;
    els.weatherChip.textContent = data.weather.label;

    // Controles do topo
    document.querySelectorAll('.seg-btn[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.weather) === data.weather.code);
    });

    const targetHourVal = data.clock.isSimulated ? String(data.clock.hour) : 'real';
    if ([...els.hourSelect.options].some((o) => o.value === targetHourVal)) {
      els.hourSelect.value = targetHourVal;
    }

    // KPIs
    els.kpiGen.textContent = fmtNum(data.kpis.generationNowKw, 2);
    const pctGen = data.kpis.panelPeakKw > 0
      ? Math.min(100, (data.kpis.generationNowKw / data.kpis.panelPeakKw) * 100)
      : 0;
    els.genProgress.style.width = `${pctGen.toFixed(1)}%`;
    els.kpiGenFoot.textContent = `Capacidade útil ${fmtNum(data.kpis.panelPeakKw, 1)} kW`;

    els.kpiCons.textContent = fmtNum(data.kpis.consumptionNowKw, 2);
    const onCount = data.appliances.filter((a) => a.ligado).length;
    els.kpiConsFoot.textContent = onCount === 1 ? '1 aparelho ativo' : `${onCount} aparelhos ativos`;

    els.kpiCov.textContent = `${data.kpis.solarCoveragePct}%`;
    els.kpiSaveMonth.textContent = fmtCurrency(Math.round(data.kpis.monthlySavingsBrl), 0);
    els.kpiSaveDay.textContent = `${fmtCurrency(data.kpis.dailySavingsBrl, 2)} de economia por dia`;

    // Janelas resumidas
    els.bestWindowVal.textContent = data.windows.bestWindow;
    els.avoidWindowVal.textContent = data.windows.avoidWindow;

    // Gráfico 24h e Lista de Aparelhos
    renderChart(data.chart24h, data.clock.hour, data.config);
    renderAppliances(data.appliances);

    // Link de acesso mobile
    if (data.network) {
      els.lanUrlText.textContent = data.network.lanUrl || data.network.localUrl;
    }
  }

  function renderChart(points, currentHour, config) {
    const W = 680;
    const H = 250;
    const pad = { top: 18, right: 16, bottom: 32, left: 38 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;

    const maxVal = Math.max(
      1.0,
      ...points.map((p) => Math.max(p.generationKw, p.plannedConsumptionKw))
    ) * 1.15;

    const xAt = (h) => pad.left + (h / 23) * innerW;
    const yAt = (v) => pad.top + innerH - (v / maxVal) * innerH;

    // Grade horizontal limpa
    const gridSteps = [0, 0.5, 1];
    const gridLines = gridSteps.map((ratio) => {
      const val = maxVal * ratio;
      const y = yAt(val);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="#94a3b8" font-size="11">${val.toFixed(1).replace('.', ',')}</text>
      `;
    }).join('');

    // Faixa sutil do horário de ponta
    let peakBand = '';
    if (config && config.pontaFim > config.pontaIni) {
      const x1 = xAt(config.pontaIni);
      const x2 = xAt(Math.min(23, config.pontaFim));
      peakBand = `
        <rect x="${x1}" y="${pad.top}" width="${Math.max(8, x2 - x1)}" height="${innerH}" fill="rgba(248,113,113,0.06)" rx="4"/>
        <text x="${(x1 + x2) / 2}" y="${pad.top + 13}" text-anchor="middle" fill="rgba(248,113,113,0.75)" font-size="10" font-weight="600">Ponta</text>
      `;
    }

    // Caminho da geração solar (área amarela + linha amarela)
    const genCoords = points.map((p) => `${xAt(p.hour).toFixed(1)},${yAt(p.generationKw).toFixed(1)}`);
    const genLine = `M ${genCoords.join(' L ')}`;
    const genArea = `${genLine} L ${xAt(23).toFixed(1)},${(pad.top + innerH).toFixed(1)} L ${xAt(0).toFixed(1)},${(pad.top + innerH).toFixed(1)} Z`;

    // Caminho do consumo recomendado (linha branca limpa)
    const loadCoords = points.map((p) => `${xAt(p.hour).toFixed(1)},${yAt(p.plannedConsumptionKw).toFixed(1)}`);
    const loadLine = `M ${loadCoords.join(' L ')}`;

    // Rótulos do eixo X a cada 3 horas
    const xLabels = [0, 3, 6, 9, 12, 15, 18, 21, 23].map((h) => `
      <text x="${xAt(h)}" y="${H - 8}" text-anchor="middle" fill="#94a3b8" font-size="11">${String(h).padStart(2, '0')}h</text>
    `).join('');

    // Marcador da hora atual
    const cx = xAt(currentHour);
    const curPoint = points[currentHour] || points[0];
    const cy = yAt(curPoint.generationKw);

    els.chartSvg.innerHTML = `
      <defs>
        <linearGradient id="solarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#facc15" stop-opacity="0.36"/>
          <stop offset="100%" stop-color="#facc15" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${peakBand}
      <path d="${genArea}" fill="url(#solarGrad)"/>
      <path d="${genLine}" fill="none" stroke="#facc15" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${loadLine}" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>
      <line x1="${cx}" y1="${pad.top}" x2="${cx}" y2="${pad.top + innerH}" stroke="rgba(250,204,21,0.45)" stroke-width="1.2" stroke-dasharray="3 3"/>
      <circle cx="${cx}" cy="${cy}" r="5" fill="#facc15" stroke="#0b0d11" stroke-width="2"/>
      ${xLabels}
    `;

    // Interação de hover / toque limpa
    els.chartSvg.onpointermove = (ev) => {
      const rect = els.chartSvg.getBoundingClientRect();
      const relX = ((ev.clientX - rect.left) / rect.width) * W;
      const ratio = Math.max(0, Math.min(1, (relX - pad.left) / innerW));
      const hour = Math.round(ratio * 23);
      const pt = points[hour];
      if (!pt) return;

      els.chartTooltip.hidden = false;
      els.chartTooltip.innerHTML = `
        <strong>${pt.label}</strong> &nbsp;•&nbsp;
        <span style="color:#facc15">Sol: ${fmtNum(pt.generationKw)} kW</span> &nbsp;|&nbsp;
        <span>Consumo: ${fmtNum(pt.plannedConsumptionKw)} kW</span>
      `;
    };

    els.chartSvg.onpointerleave = () => {
      els.chartTooltip.hidden = true;
    };
  }

  function renderAppliances(appliances) {
    els.applianceList.innerHTML = appliances.map((ap) => {
      const tagClass = ap.flexivel ? 'tag-ideal' : 'tag-continuous';
      return `
        <div class="appliance-item ${ap.ligado ? 'is-on' : ''}">
          <div class="appliance-info">
            <div class="appliance-title-row">
              <span class="appliance-name">${escapeHtml(ap.nome)}</span>
              <span class="appliance-power">${Math.round(ap.potenciaW)} W</span>
            </div>
            <div class="appliance-meta-row">
              <span class="${tagClass}">${escapeHtml(ap.recommendationTag)}</span>
              <span class="appliance-advice">${escapeHtml(ap.adviceText)}</span>
            </div>
          </div>

          <div class="appliance-controls">
            <button type="button" class="edit-btn" data-edit="${ap.id}" title="Editar aparelho" aria-label="Editar ${escapeHtml(ap.nome)}">✎</button>
            <label class="switch" title="${ap.ligado ? 'Desligar' : 'Ligar'} ${escapeHtml(ap.nome)}">
              <input type="checkbox" data-toggle="${ap.id}" ${ap.ligado ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        </div>
      `;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Eventos de Clima e Horário
  document.querySelectorAll('.seg-btn[data-weather]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const data = await api('/api/config', {
        method: 'PATCH',
        body: JSON.stringify({ clima: Number(btn.dataset.weather) })
      });
      renderDashboard(data);
    });
  });

  els.hourSelect.addEventListener('change', async () => {
    const val = els.hourSelect.value;
    const horaSimulada = val === 'real' ? null : Number(val);
    const data = await api('/api/config', {
      method: 'PATCH',
      body: JSON.stringify({ horaSimulada })
    });
    renderDashboard(data);
  });

  // Delegação na lista de aparelhos (Toggle e Editar)
  els.applianceList.addEventListener('change', async (ev) => {
    const toggleId = ev.target.dataset.toggle;
    if (!toggleId) return;
    const data = await api(`/api/appliances/${encodeURIComponent(toggleId)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ ligado: ev.target.checked })
    });
    renderDashboard(data);
  });

  els.applianceList.addEventListener('click', (ev) => {
    const editBtn = ev.target.closest('[data-edit]');
    if (!editBtn || !latestState) return;
    const ap = latestState.appliances.find((a) => a.id === editBtn.dataset.edit);
    if (!ap) return;
    openApplianceModal(ap);
  });

  // Modal de Aparelho
  function openApplianceModal(ap = null) {
    els.apId.value = ap ? ap.id : '';
    els.applianceModalTitle.textContent = ap ? 'Editar Aparelho' : 'Novo Aparelho';
    els.apNome.value = ap ? ap.nome : '';
    els.apPotencia.value = ap ? ap.potenciaW : '';
    els.apDuracao.value = ap ? ap.duracaoH : '1';
    els.apFlexivel.value = ap ? String(ap.flexivel) : 'true';
    els.apHabitual.value = ap && ap.habitual >= 0 ? ap.habitual : '19';
    els.habitualFieldWrap.hidden = els.apFlexivel.value !== 'true';
    els.deleteApplianceBtn.hidden = !ap;
    els.applianceModal.showModal();
  }

  document.getElementById('addApplianceBtn').addEventListener('click', () => openApplianceModal(null));

  els.apFlexivel.addEventListener('change', () => {
    els.habitualFieldWrap.hidden = els.apFlexivel.value !== 'true';
  });

  els.applianceForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const id = els.apId.value;
    const payload = {
      nome: els.apNome.value.trim(),
      potenciaW: Number(els.apPotencia.value),
      duracaoH: Number(els.apDuracao.value),
      flexivel: els.apFlexivel.value === 'true',
      habitual: Number(els.apHabitual.value)
    };

    const data = id
      ? await api(`/api/appliances/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) })
      : await api('/api/appliances', { method: 'POST', body: JSON.stringify(payload) });

    els.applianceModal.close();
    renderDashboard(data);
  });

  els.deleteApplianceBtn.addEventListener('click', async () => {
    const id = els.apId.value;
    if (!id) return;
    const data = await api(`/api/appliances/${encodeURIComponent(id)}`, { method: 'DELETE' });
    els.applianceModal.close();
    renderDashboard(data);
  });

  // Modal de Ajustes do Sistema
  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    if (!latestState) return;
    const c = latestState.config;
    els.cfgKwp.value = c.kwp;
    els.cfgTarifa.value = c.tarifa;
    els.cfgPontaIni.value = c.pontaIni;
    els.cfgPontaFim.value = c.pontaFim;
    els.cfgMultPonta.value = c.multPonta;
    els.settingsModal.showModal();
  });

  els.settingsForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const data = await api('/api/config', {
      method: 'PATCH',
      body: JSON.stringify({
        kwp: Number(els.cfgKwp.value),
        tarifa: Number(els.cfgTarifa.value),
        pontaIni: Number(els.cfgPontaIni.value),
        pontaFim: Number(els.cfgPontaFim.value),
        multPonta: Number(els.cfgMultPonta.value)
      })
    });
    els.settingsModal.close();
    renderDashboard(data);
  });

  document.getElementById('resetDefaultBtn').addEventListener('click', async () => {
    const data = await api('/api/config/reset', { method: 'POST' });
    els.settingsModal.close();
    renderDashboard(data);
  });

  els.copyLanBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(els.lanUrlText.textContent);
      els.copyLanBtn.textContent = 'Copiado!';
      setTimeout(() => { els.copyLanBtn.textContent = 'Copiar'; }, 1500);
    } catch {
      // Silencioso caso clipboard não esteja disponível em HTTP local
    }
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close)?.close();
    });
  });

  // Inicialização: Stream SSE em tempo real + fallback inicial
  function connectRealtime() {
    api('/api/dashboard').then(renderDashboard).catch(console.error);

    const es = new EventSource('/api/events');
    es.onmessage = (ev) => {
      try {
        renderDashboard(JSON.parse(ev.data));
      } catch {
        // Ignora mensagens malformadas
      }
    };
  }

  connectRealtime();
})();
