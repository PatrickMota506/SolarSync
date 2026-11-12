# SolarSync — Documentação do Projeto

**Disciplina:** Engenharia de Sistemas — Projeto Final
**Linguagem / stack:** C (padrão C99), biblioteca padrão + `math.h`, interface de terminal (ANSI)

---

## 1. Resumo

O **SolarSync** é um sistema em C, com interface de terminal, que ajuda o usuário de uma casa com painéis solares a **economizar energia e dinheiro**. Ele simula a geração solar hora a hora, compara com o consumo da casa e responde:

1. **Quando posso usar mais energia?** (horários com sobra solar)
2. **Quando devo usar menos?** (horário de ponta ou sem sol)
3. **Qual o melhor horário para ligar cada aparelho?** (recomendação de agendamento)
4. **Quanto eu economizo seguindo as recomendações?** (relatório comparativo)

## 2. Problema e justificativa

Quem tem painéis solares costuma consumir energia nos horários errados: a geração se concentra no meio do dia, mas muitos aparelhos pesados (máquina de lavar, secadora, ferro, aquecedor de água) são ligados no fim da tarde e à noite, justamente quando não há sol e a tarifa pode ser mais cara (horário de ponta). O resultado é que a energia solar é desperdiçada ao meio-dia e a conta de luz continua alta à noite.

**Ideia central:** deslocar o consumo flexível para as horas de maior geração, sem reduzir o uso, apenas mudando o horário.

## 3. Objetivos

**Objetivo geral:** criar uma ferramenta simples que oriente o uso da energia solar ao longo do dia.

**Objetivos específicos:**
- Modelar a geração solar diária em função da potência instalada, eficiência e clima.
- Classificar cada hora do dia em *use mais*, *moderado* ou *use menos*.
- Calcular o melhor horário para cada aparelho flexível.
- Estimar a economia diária, mensal e anual.
- Permitir cadastrar os aparelhos reais da casa e salvar os dados.

## 4. Levantamento de requisitos

### 4.1 Partes interessadas
| Parte interessada | Interesse |
|---|---|
| Morador da casa | Reduzir a conta de luz com pouco esforço |
| Instalador / empresa de energia solar | Mostrar o valor do sistema instalado ao cliente |
| Professor / avaliador | Verificar aplicação de Engenharia de Sistemas |

### 4.2 Requisitos funcionais
| ID | Requisito |
|---|---|
| RF01 | Exibir geração, consumo base, saldo e tarifa hora a hora |
| RF02 | Classificar cada hora em verde, amarelo ou vermelho |
| RF03 | Informar a situação atual (pelo relógio do computador) e as próximas janelas |
| RF04 | Informar se um aparelho específico pode ser ligado agora |
| RF05 | Recomendar o melhor horário de uso de cada aparelho flexível |
| RF06 | Gerar relatório comparando "hábito atual" × "com SolarSync" |
| RF07 | Cadastrar e remover aparelhos |
| RF08 | Configurar potência dos painéis, eficiência, tarifa, horário de ponta e clima |
| RF09 | Salvar e carregar os dados automaticamente |

### 4.3 Requisitos não funcionais
| ID | Requisito |
|---|---|
| RNF01 | Rodar em terminal, sem bibliotecas externas além da padrão C |
| RNF02 | Validar toda entrada do usuário (sem travar com texto ou números inválidos) |
| RNF03 | Compilar sem avisos com `-Wall -Wextra` |
| RNF04 | Usar cores ANSI para facilitar a leitura (verde / amarelo / vermelho) |
| RNF05 | Resposta imediata (cálculos leves, 24 horas × poucos aparelhos) |

## 5. Casos de uso principais

**UC01 — Descobrir quando usar mais energia.** O usuário abre o *Painel do dia* e vê os horários verdes.

**UC02 — Decidir se liga um aparelho agora.** No menu *Semáforo agora*, escolhe o aparelho. O sistema responde se o sol cobre o consumo e, se não, sugere o melhor horário.

**UC03 — Planejar a rotina da casa.** No menu *Melhores horários*, o usuário vê uma tabela com horário habitual × sugerido e a economia mensal.

**UC04 — Medir o ganho.** No *Relatório de economia*, vê consumo, energia solar usada, energia da rede e custo antes e depois.

## 6. Arquitetura

Programa em camadas, em um único arquivo (`solarsync.c`) organizado por seções:

```
┌─────────────────────────────────────────────┐
│  Interface (telas e menu)                   │  tela_painel, tela_agora,
│                                             │  tela_recomendacoes, tela_relatorio...
├─────────────────────────────────────────────┤
│  Lógica de otimização                       │  melhor_inicio, otimizar, simular
├─────────────────────────────────────────────┤
│  Modelo de energia                          │  geracao, tarifa_hora, base_kw,
│                                             │  carga_hora, status_hora
├─────────────────────────────────────────────┤
│  Dados e persistência                       │  Sistema, Aparelho, salvar, carregar
├─────────────────────────────────────────────┤
│  Entrada segura (validação)                 │  ler_linha, ler_int, ler_double
└─────────────────────────────────────────────┘
```

### 6.1 Estruturas de dados

```c
typedef struct {            // Aparelho
    char   nome[32];
    double potencia_w;      // watts
    double duracao_h;       // horas de uso por dia
    int    flexivel;        // 1 = pode mudar de horário
    int    habitual;        // hora em que o usuário costuma ligar
} Aparelho;

typedef struct {            // Sistema solar e tarifa
    double kwp, eficiencia, tarifa, mult_ponta;
    int    ponta_ini, ponta_fim, clima;
} Sistema;
```

### 6.2 Persistência
Arquivo texto `dados_solarsync.txt`, campos separados por `;`. É lido ao iniciar e gravado ao sair. Se o arquivo não existir ou estiver corrompido, o sistema carrega valores padrão.

## 7. Modelo matemático

**Geração solar** na hora *h* (kW), com sol entre 06h e 18h:

```
G(h) = kWp × eficiência × fator_clima × sen( π × (h + 0,5 − 6) / 12 )
```

Fatores de clima: ensolarado = 1,00; parcialmente nublado = 0,55; nublado = 0,20 (valores de referência do modelo, ajustáveis no código).

**Consumo base** (aparelhos contínuos, distribuídos nas 24 h):

```
Base = Σ ( potência_kW × horas_de_uso / 24 )
```

**Saldo** na hora *h*: `Saldo(h) = G(h) − Base`

**Classificação:**
- **Verde (use mais):** Saldo ≥ 0,5 kW
- **Vermelho (use menos):** horário de ponta sem sobra solar
- **Amarelo (moderado):** demais casos (usa parte da rede em tarifa normal)

**Tarifa:** `T(h) = tarifa` fora da ponta e `tarifa × multiplicador` na ponta.

**Custo de um aparelho** iniciado na hora *s*: para cada hora de uso, a energia que o sol não cobre (`carga − min(carga, saldo⁺)`) é multiplicada pela tarifa da hora.

## 8. Algoritmo de otimização

Problema: escolher o horário de início de cada aparelho flexível para minimizar o custo total.

Abordagem **gulosa**:
1. Calcular o saldo solar de cada hora (`geração − base`).
2. Ordenar os aparelhos flexíveis por potência, do maior para o menor.
3. Para cada aparelho, testar todos os inícios possíveis entre 06h e 22h e escolher o de menor custo.
4. Descontar a carga do aparelho escolhido do saldo, para que o próximo aparelho não "reutilize" a mesma sobra solar.

Complexidade: O(A × H × H) com A ≤ 20 aparelhos e H = 24 horas — instantâneo.

**Por que guloso?** É simples de explicar, muito rápido e dá bons resultados para este problema; a solução ótima global exigiria busca exaustiva (24^A combinações).

## 9. Validação da ideia

A validação foi feita em três frentes:

1. **Simulação com cenário padrão** (5 kWp, tarifa R$ 0,90, ponta 18h–21h com tarifa dobrada, dia ensolarado, 5 aparelhos flexíveis):

| | Hábito atual | Com SolarSync |
|---|---|---|
| Consumo total | 14,40 kWh | 14,40 kWh |
| Energia solar usada | 3,18 kWh | 11,22 kWh |
| Cobertura solar | 22,0 % | 78,0 % |
| Custo diário | R$ 18,06 | R$ 3,57 |

O consumo total não muda: só o **horário**. A economia vem de usar o sol disponível no lugar da rede. (Os valores são de simulação com parâmetros fictícios, não medições reais.)

2. **Teste de usabilidade (sugestão a executar):** pedir a 3–5 pessoas que usem o menu *Posso ligar agora?* e coletar se entenderam a resposta e se mudariam o horário de algum aparelho.

3. **Comparação com dados reais (sugestão):** substituir tarifa, potência dos painéis e aparelhos pelos dados de uma conta de luz real e comparar com a estimativa do sistema.

## 10. Testes realizados

| Teste | Resultado esperado | Resultado |
|---|---|---|
| Compilação com `-Wall -Wextra -std=c99` | Sem avisos | OK |
| Painel do dia, clima ensolarado | Pico de ~3,97 kW ao meio-dia, zero à noite | OK |
| Horas vermelhas | 18h, 19h e 20h (ponta) | OK |
| Recomendação | Aparelhos movidos para 07h–12h | OK |
| Relatório | Consumo igual nos dois cenários, custo menor no otimizado | OK |
| Posso ligar agora? | Resposta coerente com o saldo da hora atual | OK |
| Salvar/carregar | Dados mantidos entre execuções | OK |
| Entrada inválida (texto, fora da faixa) | Mensagem e nova tentativa | OK |

## 11. Limitações

- A geração é um **modelo simplificado** (curva senoidal fixa, sem variação por estação do ano ou localização).
- O clima é escolhido manualmente pelo usuário; não há integração com previsão do tempo.
- O consumo base é uma média diária, não uma curva real.
- A sobra solar não gera crédito (conservador); em alguns sistemas a energia injetada na rede abate a conta.
- A otimização gulosa não garante o ótimo global.
- Não há baterias no modelo.

## 12. Trabalhos futuros

- Integrar previsão do tempo via API (em outra linguagem ou com biblioteca de rede).
- Incluir bateria e créditos de energia injetada.
- Importar a curva real de consumo (medidor inteligente).
- Interface web ou aplicativo móvel.
- Alertas automáticos ("ligue a máquina agora, o sol está forte").

## 13. Relação com os critérios de avaliação

| Critério | Como o projeto atende |
|---|---|
| Escrita / documentação | Este documento + manual do usuário |
| Apresentação individual | Roteiro em `APRESENTACAO.md` |
| Validação da ideia | Seção 9 (simulação, teste de usabilidade, comparação com dados reais) |
| Criatividade | Semáforo de energia, "posso ligar agora?" e otimização de horários |
| Resolução | Sistema funcional, testado e sem avisos de compilação |

## 14. Estrutura de arquivos

```
solarsync/
├── solarsync.c          código-fonte
├── Makefile             compilação (make)
├── DOCUMENTACAO.md      este documento
├── MANUAL.md            manual do usuário
├── APRESENTACAO.md      roteiro da apresentação
└── MARKETING.md         material opcional de marketing
```
