# SolarSync

**Use a energia do sol na hora certa.**

Sistema para orientar e monitorar o consumo de energia em residências com painéis solares. O projeto conta com:
- **Dashboard Web de Monitoramento (v2.0 — Node.js):** interface gráfica responsiva para **notebook e celular** em tema *dark* (preto, branco e amarelo solar), com atualização em tempo real, curva de 24h interativa, controle direto de aparelhos e preparação modular para futura integração com hardware.
- **Versão de Terminal (v1.0 — C99):** simulador original em linha de comando com semáforo em cores ANSI.

---

## Como rodar o Dashboard Web (Node.js)

Requisitos: **Node.js 18+** (sem necessidade de instalar dependências externas).

```bash
npm start
```

- **No Notebook:** abra `http://localhost:3030`
- **No Celular (mesma rede Wi-Fi):** abra o endereço da rede local exibido no terminal ou no menu **Ajustes** do painel (ex.: `http://192.168.x.x:3030`).

Para rodar os testes automatizados do motor e da API:

```bash
npm test
```

### Principais recursos do Dashboard Web

- **Visual limpo e direto:** filtra dados técnicos desnecessários e destaca apenas o que importa para a decisão do usuário (orientação do momento, geração atual, consumo atual, cobertura solar e economia mensal).
- **Gráfico interativo 24h:** compara a curva de geração solar com o consumo recomendado e indica a faixa de horário de ponta.
- **Controle em tempo real (Notebook e Celular):** permite ligar/desligar, adicionar, editar ou remover aparelhos com sincronização imediata via *Server-Sent Events* (SSE).
- **Simulação rápida de horário e clima:** permite alternar entre o relógio em tempo real ou qualquer horário do dia (ex.: pico das 12h) e testar dias ensolarados, parcialmente nublados ou nublados.

---

## Resultados na simulação padrão

Cenário de referência (5 kWp, eficiência de 80%, tarifa de R$ 0,90/kWh, ponta das 18h às 21h com tarifa dobrada, dia ensolarado e 5 aparelhos flexíveis):

| Indicador | Hábito atual | Com SolarSync |
|---|---:|---:|
| Consumo total | 14,40 kWh | 14,40 kWh |
| Energia solar usada | 3,18 kWh | 11,22 kWh |
| Cobertura solar | 22,0% | 78,0% |
| Custo diário | R$ 18,06 | R$ 3,57 |

---

## Como compilar e executar a versão CLI (C99)

**Linux / macOS / WSL:**

```bash
make
./solarsync
```

**Windows (MinGW):**

```bash
gcc -std=c99 -O2 -o solarsync.exe solarsync.c -lm
chcp 65001
solarsync.exe
```

---

## Estrutura e documentos do projeto

| Caminho | Descrição |
|---|---|
| [`src/server.js`](src/server.js) | Servidor HTTP em Node.js com API REST e sincronização em tempo real (SSE) |
| [`src/engine.js`](src/engine.js) | Motor matemático de energia, otimização gulosa e preparação de indicadores do painel |
| [`src/store.js`](src/store.js) | Persistência local automática do estado e aparelhos (`data/state.json`) |
| [`src/hardwareAdapter.js`](src/hardwareAdapter.js) | Interface desacoplada preparada para futura integração com hardware físico |
| [`public/`](public/) | Interface gráfica Web responsiva (HTML, CSS Dark/Branco/Amarelo e JS) |
| [`docs/RELATORIO_ARQUITETURA_V2.md`](docs/RELATORIO_ARQUITETURA_V2.md) | Relatório de projeto da v2.0 e análise de viabilidade técnica, elétrica e regulatória |
| [`docs/REGISTRO_INTERACOES_IA.md`](docs/REGISTRO_INTERACOES_IA.md) | Registro completo dos prompts e respostas de desenvolvimento para entrega acadêmica |
| [`solarsync.c`](solarsync.c) | Código-fonte original da versão de terminal em C99 |
| [`DOCUMENTACAO.md`](DOCUMENTACAO.md) | Documentação técnica inicial de Engenharia de Sistemas |
| [`MANUAL.md`](MANUAL.md) | Manual do usuário da versão de terminal |
| [`APRESENTACAO.md`](APRESENTACAO.md) | Roteiro de apresentação do projeto |
| [`MARKETING.md`](MARKETING.md) | Material opcional de divulgação |
