# Registro de Prompts e Respostas — Evolução do Projeto SolarSync

**Disciplina:** Engenharia de Sistemas  
**Projeto:** SolarSync — Orientação, Monitoramento e Controle Inteligente de Energia Solar  
**Repositório Oficial no GitHub:** https://github.com/PatrickMota506/SolarSync  

---

## Sumário da Entrega e Histórico de Commits

Este documento registra na íntegra as interações (prompts do autor e respostas técnicas do assistente de IA) utilizadas na validação, análise de arquitetura/viabilidade e implementação da evolução web (**SolarSync v2.0**).

| Commit | Descrição | Etapa |
|---|---|---|
| `7930765` | `feat: adiciona projeto SolarSync completo (codigo C99 e documentacao)` | Validação e publicação da base CLI em C99 |
| `a49c5b6` | `docs: adiciona relatorio de arquitetura e viabilidade da v2.0` | Esquema de projeto e análise de viabilidade |
| `07ad77d` | `feat(server): implementa servidor Node.js, motor solar e API em tempo real` | Backend de monitoramento em Node.js + testes |
| `361eadf` | `feat(ui): cria dashboard web responsivo dark e amarelo para notebook e celular` | Interface gráfica Web limpa (Dark/Branco/Amarelo) |
| `6ce5789` | `docs: atualiza README com instrucoes do servidor web Node.js` | Documentação de execução |
| `27fe8ee` | `fix(server): define porta 3030 com fallback automatico quando ocupada` | Resiliência de porta de rede |

---

## Sessão 1 — Validação da Base em C99 e Publicação Inicial no GitHub (12/11/2026)

### Interação 1 — Leitura, compilação e validação funcional do código base
**Data/Hora:** 12/11/2026 às 19:53

**Prompt do Aluno:**
> SolarSync é um projeto criado para auxiliar o uso de energia solar. leia o projeto criado pelo claude e rode aqui. Se estiver tudo ok, preciso que suba no meu github. *(Anexo: `SolarSync.zip`)*

**Resposta do Assistente:**
> Li todos os arquivos do projeto **SolarSync**, extraí para o diretório de projetos `SolarSync`, compilei e executei todos os módulos.
>
> **1. Revisão do Projeto**  
> O projeto está completo, bem estruturado e consistente entre código e documentação:
> - **Código-fonte ([`solarsync.c`](../solarsync.c)):** Implementado em C99 puro, dividido em camadas:
>   - **Modelo de energia:** `geracao`, `tarifa_hora`, `base_kw`, `carga_hora` e `status_hora`.
>   - **Otimização e simulação:** Algoritmo guloso em `melhor_inicio`, `otimizar` e `simular`.
>   - **Persistência:** `padrao`, `salvar` e `carregar`.
>   - **Interface de terminal:** `tela_painel`, `tela_agora`, `tela_recomendacoes`, `tela_relatorio`, `tela_aparelhos` e `tela_config`.
> - **Documentação e Build:** [`README.md`](../README.md), [`DOCUMENTACAO.md`](../DOCUMENTACAO.md), [`MANUAL.md`](../MANUAL.md), [`APRESENTACAO.md`](../APRESENTACAO.md), [`MARKETING.md`](../MARKETING.md) e [`Makefile`](../Makefile).
>
> **2. Compilação e Execução**  
> Compilado via WSL (Ubuntu / GCC 13.3.0) usando o `Makefile` (`gcc -Wall -Wextra -std=c99 -O2 -o solarsync solarsync.c -lm`), sem nenhum aviso ou erro, testando todas as opções do menu:
> - **Opção 1 (Painel do dia):** Curva senoidal com pico de `3.97 kW` (11h–12h), janelas verdes das `07h` às `16h` e vermelhas das `18h` às `20h`.
> - **Opção 2 (Semáforo agora):** Lê o horário do sistema, informa o status em tempo real e avalia o custo de ligar qualquer aparelho cadastrado no momento vs. melhor horário restante.
> - **Opção 3 (Melhores horários):** Desloca os 5 aparelhos flexíveis da ponta noturna (`18h–21h`) para a janela solar (`07h–12h`), estimando economia de `R$ 434,70/mês`.
> - **Opção 4 (Relatório de economia):** Confirma os números exatos da documentação (`14.40 kWh` de consumo, cobertura solar subindo de `22.0%` para `78.0%`, custo caindo de `R$ 18,06` para `R$ 3,57` por dia).
> - **Opções 5, 6 e 0:** Listagem/cadastro de aparelhos, configuração do sistema e persistência em `dados_solarsync.txt` funcionando perfeitamente.
>
> **3. Preparação para o GitHub**  
> Repositório Git local inicializado na branch `main`, adicionado [`.gitignore`](../.gitignore) (ignorando binários e `dados_solarsync.txt`) e criado o commit inicial com todos os arquivos do projeto, aguardando URL do repositório remoto ou instalação do GitHub CLI (`gh`).

---

### Interações 2 a 5 — Criação do Repositório Remoto e Publicação no GitHub
**Data/Hora:** 12/11/2026 (19:58 – 22:52)

**Prompt do Aluno (19:58):**
> instale o CLI

**Resposta do Assistente:**
> Iniciei a instalação do GitHub CLI (`gh`) via `winget`. Aguardando a conclusão da instalação para prosseguir com a autenticação e criação do repositório.

**Prompt do Aluno (20:15):**
> eu crio o repositório vazio aqui.

**Resposta do Assistente:**
> Perfeito! Cancelei a instalação do CLI. Assim que criar o repositório vazio no GitHub (sem marcar *Add a README* ou *.gitignore*, pois já estão prontos no commit local), envie a URL dele aqui que eu faço o `git push` imediatamente.

**Prompt do Aluno (20:17 / retomada às 22:39):**
> [PatrickMota506/SolarSync: Projeto para auxilio de utilização de Energia Solar.](https://github.com/PatrickMota506/SolarSync)  
> vamos retomar aqui, ignore este link que enviei por engano e suba o projeto no github

**Resposta do Assistente:**
> O GitHub CLI (`gh`) portátil foi instalado e autenticado via fluxo seguro de navegador na conta `PatrickMota506`.  
> Pronto! O projeto **SolarSync** foi enviado com sucesso para o seu GitHub:
> - **Repositório:** https://github.com/PatrickMota506/SolarSync
> - **Branch:** `main` (commit `7930765`)
> - **Arquivos publicados:** `solarsync.c`, `Makefile`, `README.md`, `DOCUMENTACAO.md`, `MANUAL.md`, `APRESENTACAO.md`, `MARKETING.md` e `.gitignore`.

---

## Sessão 2 — Planejamento Arquitetural, Análise de Viabilidade e Dashboard Web v2.0 (06/12/2026)

### Interação 6 — Diagnóstico do Estado Atual e Avaliação da Interface
**Data/Hora:** 06/12/2026 às 21:58

**Prompt do Aluno:**
> como está o projeto solar sync ? quero testar a interface, preciso fazer melhorias.

**Resposta do Assistente:**
> **Estado atual do projeto:**  
> O projeto está limpo e sincronizado com a branch `main` no GitHub (`https://github.com/PatrickMota506/SolarSync`), contendo o código C99 (`solarsync.c`, 583 linhas), `Makefile` e toda a documentação.
>
> **O que a interface atual oferece (`solarsync.c`):**  
> Interface de linha de comando (CLI) simples com cores ANSI básicas:
> 1. **Painel do dia:** tabela das `00h` às `23h` com gráfico em barras de `#` e semáforo de cores.
> 2. **Semáforo agora:** consulta o relógio atual e diz se compensa ligar determinado aparelho no momento.
> 3. **Melhores horários:** tabela comparando o horário habitual com o horário otimizado.
> 4. **Relatório de economia:** comparativo diário, mensal e anual (`Hábito atual` vs. `Com SolarSync`).
> 5. **Aparelhos da casa:** permite listar, adicionar e remover (ainda sem opção de editar aparelho existente).
> 6. **Configurar sistema e clima:** altera potência (`kWp`), eficiência, tarifa, horário de ponta e clima.
>
> **Próximos passos sugeridos:**  
> 1. Melhorar a interface de terminal em C (TUI);  
> 2. Criar uma Interface Web / Gráfica moderna no navegador; ou  
> 3. Ajustes específicos de regras e funcionalidades.

---

### Interação 7 — Especificação de Interface Gráfica (Notebook e Celular), Controle e Análise de Viabilidade
**Data/Hora:** 06/12/2026 às 22:04

**Prompt do Aluno:**
> Show, vamos criar uma interface gráfica para visualização em notebook e celuar. preciso que se comunique com o hardware responsável pelo controle de energia, mas que eu possa ter um controle pelo notebook. Neste cenário que te passei, gere um relatório com o esquema de projeto e as alterações que precisaremos fazer. Analise a viabilidade deste sistema para uma possível implementaçao real no futuro. no momento estamos só em laboratório...

**Resposta do Assistente:**
> Gerei o relatório técnico completo (disponibilizado e versionado em [`docs/RELATORIO_ARQUITETURA_V2.md`](RELATORIO_ARQUITETURA_V2.md)), contendo:
> - **Esquema de arquitetura em camadas e fluxos em tempo real:** Notebook como servidor central e estação mestre de controle, Celular acessando via Wi-Fi local (Web responsiva / PWA) e Camada de Abstração de Hardware (HAL) para comunicação com microcontroladores (ESP32/Arduino).
> - **Mapeamento das alterações em relação ao `solarsync.c`:** transição de loop bloqueante `stdin` para servidor assíncrono em tempo real, evolução do modelo de dados das cargas e persistência automática.
> - **Análise de viabilidade para implementação real futura:**
>   - *Técnica:* uso de medidores não invasivos (TCs SCT-013 / PZEM-004T / Modbus) e diferenciação prática entre cargas de acionamento direto (*boilers*, bombas) e eletrodomésticos digitais modernos.
>   - *Elétrica e Normativa:* isolamento de potência com contatores modulares DIN, conformidade com ABNT NBR 5410, NBR 16690 e NR-10, e futura migração do servidor do notebook para gateway embarcado 24/7 (ex.: Raspberry Pi / ESP32).
>   - *Econômica e Regulatória:* ganho direto de autoconsumo simultâneo diante da **Lei nº 14.300/2022** (cobrança de Fio B na energia injetada) e **Tarifa Branca**, com estimativa de custo (BOM de bancada vs. piloto residencial) e *payback* estimado entre 4 e 12 meses.
>
> Ao final, foram alinhadas 3 decisões para início da implementação: disponibilidade atual do hardware em bancada, escolha da stack do servidor local (Node.js vs. Python) e versionamento do relatório no repositório GitHub.

---

### Interação 8 — Implementação do Servidor Node.js e Dashboard Web (Dark, Branco e Amarelo)
**Data/Hora:** 06/12/2026 às 22:20

**Prompt do Aluno:**
> Show de bola, no momento vamos deixar a parte do hardware de lado, pois eu não tenho o hardware em mão agora, então ficará como implementação futura. Focando na parte do servidor de monitoramento, vamosutilizar node.js para a interface. quero uma página dark com mistura de branco e amarelo na paleta de cores. Preciso de algo mais simples, mas minimamente agradável visualmente, como um dashboard padrão mesmo. Filtre dados desnecessários que o usúario não precisa ver na interface visual. Pode salvar no github na parte de documentação e gerar os comits conforme formos evoluindo o projeto, para fim de registro.

**Resposta do Assistente:**
> O servidor de monitoramento em **Node.js** e o novo **Dashboard Web Responsivo** foram implementados, testados, colocados em execução e versionados incrementalmente no GitHub (`https://github.com/PatrickMota506/SolarSync`):
>
> **O que foi construído e filtrado:**
> - **Interface limpa (Dark + Branco + Amarelo):** [`public/index.html`](../public/index.html), [`public/styles.css`](../public/styles.css) e [`public/app.js`](../public/app.js) — sem tabelas extensas ou dados técnicos desnecessários na tela principal, mantendo apenas:
>   - Banner direto de orientação do momento;
>   - 4 indicadores essenciais (**Geração Solar Agora**, **Consumo Agora**, **Aproveitamento Solar** e **Economia Estimada**);
>   - Gráfico interativo de 24h (Geração Solar vs. Consumo Ideal, com consulta por toque/mouse);
>   - Controle de **Aparelhos da Casa** (ligar/desligar, adicionar, editar e remover) sincronizado em tempo real entre notebook e celular, com os parâmetros técnicos recolhidos no modal discreto **Ajustes**.
> - **Backend Node.js modular:** [`src/server.js`](../src/server.js), [`src/engine.js`](../src/engine.js), [`src/store.js`](../src/store.js) e o adaptador isolado [`src/hardwareAdapter.js`](../src/hardwareAdapter.js) pronto para receber a comunicação com o hardware no futuro, validados por testes automatizados em [`test/engine.test.js`](../test/engine.test.js).
> - **Documentação registrada:** [`docs/RELATORIO_ARQUITETURA_V2.md`](RELATORIO_ARQUITETURA_V2.md) e [`README.md`](../README.md).
>
> **Sequência de commits gerados e enviados ao GitHub (`main`):**
> 1. `a49c5b6` — `docs: adiciona relatorio de arquitetura e viabilidade da v2.0`
> 2. `07ad77d` — `feat(server): implementa servidor Node.js, motor solar e API em tempo real`
> 3. `361eadf` — `feat(ui): cria dashboard web responsivo dark e amarelo para notebook e celular`
> 4. `6ce5789` — `docs: atualiza README com instrucoes do servidor web Node.js`
> 5. `27fe8ee` — `fix(server): define porta 3030 com fallback automatico quando ocupada`

---

### Interação 9 — Consolidação do Registro de Prompts para Entrega Acadêmica
**Data/Hora:** 06/12/2026 às 22:57

**Prompt do Aluno:**
> O dashboard ta show de bola. Agora preciso registrar os prompts deste chat e as respostas para entrega ao meu professor como requisito da analise do projeto junto ao link do repositório do github.

**Resposta do Assistente:**
> Consolidação integral das interações deste chat estruturada neste documento ([`docs/REGISTRO_INTERACOES_IA.md`](REGISTRO_INTERACOES_IA.md)), vinculada ao [`README.md`](../README.md) e publicada no repositório oficial do projeto no GitHub (`https://github.com/PatrickMota506/SolarSync`) para avaliação docente.
