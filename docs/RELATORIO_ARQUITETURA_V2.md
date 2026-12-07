# Relatório de Projeto e Viabilidade — SolarSync v2.0

**Projeto:** SolarSync — Sistema Ciberfísico de Gestão e Controle de Energia Solar  
**Fase Atual:** Ambiente de Laboratório / Servidor de Monitoramento Web  
**Objetivo desta Evolução:** Migrar da simulação em terminal texto (`v1.0`) para uma arquitetura com **Servidor de Monitoramento em Node.js**, **Interface Gráfica Responsiva (Notebook e Celular)** e preparação modular para **futura integração com Hardware de Controle de Energia**.

---

## 1. Visão Geral do Novo Cenário

Na versão inicial ([`solarsync.c`](../solarsync.c)), o SolarSync opera como um simulador isolado em linha de comando: estima a geração por uma curva senoidal fixa, calcula horários ideais via algoritmo guloso e exibe tabelas ANSI no terminal.

Na evolução **SolarSync v2.0**, o sistema é organizado em três pilares (sendo os dois primeiros implementados agora em software e o terceiro preparado para etapa futura de bancada):

1. **Notebook (Servidor Central Node.js + Painel Web de Controle):** executa o motor de decisão do SolarSync, gerencia o estado dos aparelhos em tempo real e serve o dashboard visual limpo para monitoramento e acionamento.
2. **Celular (Interface Mobile Responsiva):** acessa o mesmo servidor pela rede local (Wi-Fi) diretamente pelo navegador, apresentando os indicadores essenciais, curva solar e controle rápido sem poluição visual.
3. **Hardware de Controle de Energia (Implementação Futura):** camada desacoplada pronta para conectar microcontroladores (ex.: **ESP32** ou **Arduino** via HTTP/MQTT/Serial) para leitura real de sensores e chaveamento físico de cargas.

---

## 2. Esquema de Projeto (Arquitetura)

### 2.1 Topologia do Sistema e Camadas

```mermaid
flowchart TB
    subgraph Clientes["Camada Visual Responsiva (Dark + Branco + Amarelo)"]
        UI_NB["Dashboard Notebook\nMonitoramento + Controle Central"]
        UI_MOB["Dashboard Celular (Wi-Fi Local)\nConsulta Rápida + Acionamento"]
    end

    subgraph Servidor["Servidor de Monitoramento Node.js (Notebook)"]
        API["Servidor HTTP + API REST + Eventos em Tempo Real (SSE)"]
        ENGINE["Motor de Energia e Otimização SolarSync\n(Curva Solar, Algoritmo Guloso e Cálculo de Economia)"]
        STORE[("Persistência Local\n(data/state.json)")]
        HAL["Adaptador de Hardware (Stub preparado p/ Futuro IoT)"]
    end

    subgraph Hardware["Futuro Hardware de Controle (Etapa Posterior)"]
        MCU["Microcontrolador (ESP32 / Arduino)"]
        SENS["Sensores de Corrente/Tensão (PZEM-004T / SCT-013)"]
        ACT["Módulo de Relés / Contatores"]
    end

    UI_NB <-->|"HTTP + SSE (localhost)"| API
    UI_MOB <-->|"HTTP + SSE (Rede Local)"| API
    API <--> ENGINE
    ENGINE <--> STORE
    ENGINE <--> HAL
    HAL -.->|"Futuro: Wi-Fi / Serial"| MCU
    SENS -.-> MCU
    MCU -.-> ACT
```

---

### 2.2 Fluxo de Comunicação em Tempo Real

```mermaid
sequenceDiagram
    participant NB_UI as Dashboard Notebook
    participant SRV as Servidor Node.js
    participant MOB_UI as Dashboard Celular
    participant HW as Adaptador Hardware (Futuro)

    NB_UI->>SRV: Conecta ao stream de tempo real (/api/events)
    MOB_UI->>SRV: Conecta ao stream de tempo real (/api/events)
    SRV-->>NB_UI: Estado inicial filtrado (KPIs, curva 24h, aparelhos)
    SRV-->>MOB_UI: Estado inicial sincronizado

    NB_UI->>SRV: Liga/Desliga aparelho ou altera clima (/api/...)
    SRV->>HW: Notifica mudança de estado da carga
    SRV->>SRV: Recalcula consumo instantâneo, saldo solar e recomendações
    SRV-->>NB_UI: Atualiza painel instantaneamente
    SRV-->>MOB_UI: Sincroniza estado no celular em tempo real
```

---

## 3. Alterações Realizadas e Planejadas sobre a v1.0

| Componente na `v1.0` (CLI em C) | Evolução na `v2.0` (Node.js Web) |
|---|---|
| Loop bloqueante em [`solarsync.c`](../solarsync.c) aguardando `stdin` | Servidor HTTP assíncrono em Node.js (`src/server.js`) com sincronização instantânea entre dispositivos via *Server-Sent Events* (SSE). |
| Tabelas extensas com 24 linhas e dados brutos de terminal | Dashboard visual **Dark + Branco + Amarelo** (`public/`), filtrando ruídos técnicos e exibindo apenas KPIs claros, gráfico de geração × consumo e recomendações diretas. |
| Sem controle de estado ligado/desligado dos equipamentos | Controle interativo de acionamento (`Ligado` / `Desligado`) em tempo real pelo notebook e celular, refletindo imediatamente no consumo atual. |
| Persistência apenas ao encerrar o programa (`dados_solarsync.txt`) | Persistência automática em JSON (`src/store.js`) a cada alteração de aparelho ou configuração, preservando o CLI original em C intacto. |
| Sem camada para hardware externo | Módulo `src/hardwareAdapter.js` isolado com interface limpa para futura conexão de relés e sensores físicos. |

---

## 4. Análise de Viabilidade para Implementação Real no Futuro

### 4.1 Viabilidade Técnica (Alta)
- **Medição real não invasiva:** Em uma residência real, a leitura de geração e consumo pode ser feita no Quadro de Distribuição (QDC) usando transformadores de corrente tipo janela (**SCT-013**) com medidores **PZEM-004T**, **Shelly EM** ou leitura direta via **Modbus TCP/RTU** do inversor solar.
- **Atuação inteligente por perfil de carga:**
  - **Cargas diretas (100% automatizáveis por contator/relé):** aquecedor de água (*boiler*), bomba de piscina, pressurizador e recarga programável.
  - **Eletrodomésticos digitais (máquina de lavar/secadora moderna):** como exigem toque físico no painel eletrônico para iniciar o ciclo, no mundo real o sistema combina **orientação/alerta visual no celular** no pico solar ou integração via APIs *Smart Home*.

### 4.2 Viabilidade Elétrica e Segurança Normativa
- **Isolamento de potência:** Na saída do laboratório para uma residência (127V/220V), relés comuns de prototipagem devem acionar **contatores modulares em trilho DIN** (ou tomadas inteligentes homologadas de 16A/20A), dimensionados conforme **ABNT NBR 5410**, **ABNT NBR 16690** e **NR-10**.
- **Servidor dedicado 24/7:** O servidor Node.js que hoje roda no Notebook durante os testes de laboratório pode migrar sem alterações de código para um mini-gateway de baixo consumo (< 5W, como **Raspberry Pi / Orange Pi**) instalado junto ao quadro ou em nuvem.

### 4.3 Viabilidade Econômica e Regulatória no Brasil (Lei nº 14.300/2022)
- Com o **Marco Legal da Geração Distribuída (Lei 14.300/2022)**, a energia solar injetada na rede durante o dia e consumida à noite passa a pagar progressivamente a componente **TUSD Fio B** (além de encargos estaduais), enquanto a energia consumida **simultaneamente à geração (autoconsumo instantâneo)** permanece **100% isenta de tarifação da distribuidora**.
- Somado à **Tarifa Branca (ANEEL)** — onde o horário de ponta custa cerca do dobro da tarifa fora de ponta —, deslocar o consumo para a janela solar maximiza o retorno financeiro sem exigir investimento elevado em baterias estacionárias.
- **Estimativa de custo físico futuro:** um kit de laboratório custa cerca de **R$ 90 a R$ 180**, enquanto um piloto residencial seguro para 3 a 4 circuitos fica na faixa de **R$ 650 a R$ 1.350**, com *payback* estimado entre **4 e 12 meses** dependendo do perfil de consumo da residência.

---

## 5. Roadmap de Evolução

- [x] **Fase 1:** Simulador e otimizador base em C99 (`solarsync.c`) + documentação de Engenharia de Sistemas.
- [x] **Fase 2 (Atual):** Servidor de monitoramento em Node.js + Dashboard Web responsivo (Notebook e Celular) com paleta Dark/Branco/Amarelo e filtragem de dados para o usuário final.
- [ ] **Fase 3 (Futura — Bancada de Hardware):** Integração do `hardwareAdapter.js` com ESP32/Arduino para leitura de sensores físicos e acionamento de relés em bancada.
- [ ] **Fase 4 (Futura — Piloto Real):** Medidores não invasivos no quadro elétrico, contatores DIN e execução contínua em gateway dedicado.
