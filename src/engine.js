/**
 * Motor de Energia e Otimização do SolarSync (Portado do modelo C99)
 *
 * Calcula geração solar hora a hora, otimização gulosa dos aparelhos flexíveis,
 * indicadores financeiros e dados filtrados para o dashboard visual.
 */

const HORAS = 24;
const JANELA_INI = 6;
const JANELA_FIM = 22;
const LIMIAR_VERDE = 0.5;
const DIAS_MES = 30;

const NOME_CLIMA = ['Ensolarado', 'Parcialmente nublado', 'Nublado'];
const FATOR_CLIMA = [1.0, 0.55, 0.2];

function geracaoHora(sis, h) {
  const centro = h + 0.5;
  if (centro < 6.0 || centro > 18.0) return 0.0;
  const fatorClima = FATOR_CLIMA[sis.clima] ?? 1.0;
  return sis.kwp * sis.eficiencia * fatorClima * Math.sin((Math.PI * (centro - 6.0)) / 12.0);
}

function ehPonta(sis, h) {
  return h >= sis.pontaIni && h < sis.pontaFim;
}

function tarifaHora(sis, h) {
  return ehPonta(sis, h) ? sis.tarifa * sis.multPonta : sis.tarifa;
}

function baseKw(aparelhos, { onlyActive = false } = {}) {
  let total = 0.0;
  for (const a of aparelhos) {
    if (!a.flexivel) {
      if (onlyActive && !a.ligado) continue;
      total += (a.potenciaW / 1000.0) * (a.duracaoH / HORAS);
    }
  }
  return total;
}

function cargaHora(aparelho, inicio, h) {
  const n = Math.ceil(aparelho.duracaoH);
  const off = h - inicio;
  if (off < 0 || off >= n) return 0.0;
  const frac = off === n - 1 ? aparelho.duracaoH - (n - 1) : 1.0;
  return (aparelho.potenciaW / 1000.0) * frac;
}

function custoJanela(sis, aparelho, inicio, residual) {
  let custo = 0.0;
  for (let h = 0; h < HORAS; h++) {
    const carga = cargaHora(aparelho, inicio, h);
    if (carga <= 0.0) continue;
    let solar = residual[h] > 0.0 ? residual[h] : 0.0;
    if (solar > carga) solar = carga;
    custo += (carga - solar) * tarifaHora(sis, h);
  }
  return custo;
}

function melhorInicio(sis, aparelho, residual, minInicio = JANELA_INI) {
  const n = Math.ceil(aparelho.duracaoH);
  let melhor = -1;
  let menor = 1e18;
  const ini = Math.max(minInicio, JANELA_INI);
  let fim = JANELA_FIM - n;
  if (fim < ini && ini === JANELA_INI) fim = ini;

  for (let s = ini; s <= fim && s + n <= HORAS; s++) {
    const c = custoJanela(sis, aparelho, s, residual);
    if (c < menor - 1e-9) {
      menor = c;
      melhor = s;
    }
  }
  return { inicio: melhor, custo: menor };
}

function otimizarHorarios(sis, aparelhos) {
  const base = baseKw(aparelhos);
  const residual = Array.from({ length: HORAS }, (_, h) => geracaoHora(sis, h) - base);
  const inicios = new Map();

  const flexiveis = aparelhos
    .filter((a) => a.flexivel)
    .slice()
    .sort((a, b) => b.potenciaW - a.potenciaW);

  for (const ap of flexiveis) {
    const { inicio } = melhorInicio(sis, ap, residual, JANELA_INI);
    const escolhido = inicio >= 0 ? inicio : ap.habitual;
    inicios.set(ap.id, escolhido);
    for (let h = 0; h < HORAS; h++) {
      residual[h] -= cargaHora(ap, escolhido, h);
    }
  }

  return inicios;
}

function simularDia(sis, aparelhos, mapaInicios) {
  const base = baseKw(aparelhos);
  let consumo = 0;
  let solar = 0;
  let rede = 0;
  let excedente = 0;
  let custo = 0;

  for (let h = 0; h < HORAS; h++) {
    let carga = base;
    for (const ap of aparelhos) {
      if (ap.flexivel) {
        const ini = mapaInicios.get(ap.id) ?? ap.habitual;
        carga += cargaHora(ap, ini, h);
      }
    }
    const g = geracaoHora(sis, h);
    const usadoSolar = Math.min(g, carga);
    consumo += carga;
    solar += usadoSolar;
    rede += carga - usadoSolar;
    excedente += g - usadoSolar;
    custo += (carga - usadoSolar) * tarifaHora(sis, h);
  }

  return { consumo, solar, rede, excedente, custo };
}

function formatRange(inicio, duracaoH) {
  const fim = Math.min(24, inicio + Math.ceil(duracaoH));
  return `${String(inicio).padStart(2, '0')}h às ${String(fim).padStart(2, '0')}h`;
}

function summarizeHourRange(hours) {
  if (!hours.length) return 'Nenhuma hoje';
  const first = hours[0];
  const last = hours[hours.length - 1] + 1;
  return `${String(first).padStart(2, '0')}h às ${String(last).padStart(2, '0')}h`;
}

function buildDashboardView(state, now = new Date()) {
  const { sistema: sis, aparelhos } = state;
  const isSimulated = Number.isInteger(sis.horaSimulada) && sis.horaSimulada >= 0 && sis.horaSimulada < 24;
  const currentHour = isSimulated ? sis.horaSimulada : now.getHours();
  const currentMinute = isSimulated ? 0 : now.getMinutes();

  const otimoMap = otimizarHorarios(sis, aparelhos);
  const habMap = new Map(aparelhos.filter((a) => a.flexivel).map((a) => [a.id, a.habitual]));

  const simHabito = simularDia(sis, aparelhos, habMap);
  const simOtimo = simularDia(sis, aparelhos, otimoMap);

  const generationNowKw = geracaoHora(sis, currentHour);
  const activeBaseKw = baseKw(aparelhos, { onlyActive: true });
  const activeFlexKw = aparelhos
    .filter((a) => a.flexivel && a.ligado)
    .reduce((acc, a) => acc + a.potenciaW / 1000.0, 0);

  const consumptionNowKw = activeBaseKw + activeFlexKw;
  const freeSolarNowKw = generationNowKw - consumptionNowKw;
  const plannedBaseKw = baseKw(aparelhos);

  // Curva de 24 horas limpa (Geração Solar vs Consumo Recomendado)
  const bestHours = [];
  const peakHours = [];
  const chart24h = [];

  for (let h = 0; h < HORAS; h++) {
    const gen = geracaoHora(sis, h);
    let plannedLoad = plannedBaseKw;
    for (const ap of aparelhos) {
      if (ap.flexivel) {
        plannedLoad += cargaHora(ap, otimoMap.get(ap.id) ?? ap.habitual, h);
      }
    }
    const isBest = gen - plannedBaseKw >= LIMIAR_VERDE;
    const isPeak = ehPonta(sis, h);
    if (isBest) bestHours.push(h);
    if (isPeak) peakHours.push(h);

    chart24h.push({
      hour: h,
      label: `${String(h).padStart(2, '0')}h`,
      generationKw: Number(gen.toFixed(2)),
      plannedConsumptionKw: Number(plannedLoad.toFixed(2)),
      isPeak,
      isBest
    });
  }

  // Semáforo/Status atual focado em linguagem simples para o usuário
  let statusLevel = 'moderate';
  let headline = 'Uso moderado de energia';
  let subheadline = 'A geração solar atual é baixa; parte do consumo usa energia da rede em tarifa normal.';

  if (freeSolarNowKw >= LIMIAR_VERDE) {
    statusLevel = 'solar';
    headline = 'Ótimo momento para usar energia';
    subheadline = `Sobra de ${freeSolarNowKw.toFixed(2).replace('.', ',')} kW dos painéis agora. Aproveite para ligar aparelhos.`;
  } else if (generationNowKw > 0.2 && freeSolarNowKw >= 0) {
    statusLevel = 'solar';
    headline = 'Consumo 100% coberto pelo sol';
    subheadline = 'Seus painéis estão suprindo todo o consumo atual da casa.';
  } else if (ehPonta(sis, currentHour)) {
    statusLevel = 'peak';
    headline = 'Horário de tarifa mais cara';
    subheadline = `Entre ${String(sis.pontaIni).padStart(2, '0')}h e ${String(sis.pontaFim).padStart(2, '0')}h a energia da rede custa mais caro. Evite aparelhos pesados.`;
  } else if (generationNowKw > 0 && freeSolarNowKw < 0) {
    statusLevel = 'moderate';
    headline = 'Consumo acima da geração atual';
    subheadline = `O sol cobre parte do uso e ${Math.abs(freeSolarNowKw).toFixed(2).replace('.', ',')} kW vêm da rede.`;
  }

  const dailySavings = Math.max(0, simHabito.custo - simOtimo.custo);
  const monthlySavings = dailySavings * DIAS_MES;
  const solarCoveragePct = simOtimo.consumo > 0 ? (simOtimo.solar / simOtimo.consumo) * 100 : 0;

  // Lista de aparelhos enriquecida apenas com informações úteis
  const residualPadrao = Array.from({ length: HORAS }, (_, h) => geracaoHora(sis, h) - plannedBaseKw);
  const appliancesView = aparelhos.map((ap) => {
    const kw = ap.potenciaW / 1000.0;
    const optStart = otimoMap.get(ap.id) ?? ap.habitual;
    let adviceText = 'Uso contínuo da casa';
    let recommendationTag = 'Uso contínuo';
    let canTurnOnNow = 'partial';

    if (ap.flexivel) {
      recommendationTag = `Ideal: ${formatRange(optStart, ap.duracaoH)}`;
      const cHab = custoJanela(sis, ap, ap.habitual, residualPadrao);
      const cOpt = custoJanela(sis, ap, optStart, residualPadrao);
      const ecoMes = Math.max(0, (cHab - cOpt) * DIAS_MES);

      const availableForThis = ap.ligado ? freeSolarNowKw + kw : freeSolarNowKw;
      if (availableForThis >= kw) {
        canTurnOnNow = 'full';
        adviceText = ap.ligado ? 'Ligado com 100% energia solar' : 'Pode ligar agora • 100% solar';
      } else if (availableForThis > 0.1) {
        canTurnOnNow = 'partial';
        adviceText = `Melhor às ${String(optStart).padStart(2, '0')}h`;
      } else {
        canTurnOnNow = 'avoid';
        adviceText = ecoMes >= 1
          ? `Melhor às ${String(optStart).padStart(2, '0')}h • Economiza R$ ${Math.round(ecoMes)}/mês`
          : `Melhor horário: ${formatRange(optStart, ap.duracaoH)}`;
      }
    } else {
      adviceText = ap.ligado ? 'Ativo na rotina da casa' : 'Desativado';
    }

    return {
      id: ap.id,
      nome: ap.nome,
      potenciaW: ap.potenciaW,
      duracaoH: ap.duracaoH,
      flexivel: ap.flexivel,
      habitual: ap.habitual,
      ligado: Boolean(ap.ligado),
      recommendationTag,
      adviceText,
      canTurnOnNow
    };
  });

  return {
    timestamp: now.toISOString(),
    clock: {
      hour: currentHour,
      minute: currentMinute,
      label: `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`,
      isSimulated,
      simulatedHour: sis.horaSimulada
    },
    weather: {
      code: sis.clima,
      label: NOME_CLIMA[sis.clima] || NOME_CLIMA[0]
    },
    status: {
      level: statusLevel,
      headline,
      subheadline
    },
    kpis: {
      generationNowKw: Number(generationNowKw.toFixed(2)),
      panelPeakKw: Number((sis.kwp * sis.eficiencia).toFixed(2)),
      consumptionNowKw: Number(consumptionNowKw.toFixed(2)),
      solarCoveragePct: Number(solarCoveragePct.toFixed(0)),
      monthlySavingsBrl: Number(monthlySavings.toFixed(2)),
      dailySavingsBrl: Number(dailySavings.toFixed(2)),
      dailyCostHabitBrl: Number(simHabito.custo.toFixed(2)),
      dailyCostOptimizedBrl: Number(simOtimo.custo.toFixed(2))
    },
    windows: {
      bestWindow: summarizeHourRange(bestHours),
      avoidWindow: summarizeHourRange(peakHours)
    },
    chart24h,
    appliances: appliancesView,
    config: {
      kwp: sis.kwp,
      eficienciaPct: Math.round(sis.eficiencia * 100),
      tarifa: sis.tarifa,
      multPonta: sis.multPonta,
      pontaIni: sis.pontaIni,
      pontaFim: sis.pontaFim
    }
  };
}

module.exports = {
  geracaoHora,
  otimizarHorarios,
  simularDia,
  buildDashboardView
};
