# SolarSync — Roteiro da Apresentação Individual

**Duração sugerida:** 7 a 10 minutos + demonstração ao vivo

## Slide 1 — Título
**SolarSync: use a energia do sol na hora certa**
Engenharia de Sistemas — Projeto Final

## Slide 2 — O problema
- Painéis solares geram mais ao meio-dia.
- Aparelhos pesados costumam ser ligados no fim da tarde e à noite, na ponta e sem sol.
- Resultado: sol desperdiçado de dia, conta alta à noite.

> Fala: "Ter painel solar não basta. O horário em que você usa a energia faz diferença na conta."

## Slide 3 — A solução
Um sistema em C, de terminal, que diz:
1. Quando usar **mais** energia
2. Quando usar **menos**
3. Qual o **melhor horário** para cada aparelho

## Slide 4 — Engenharia de Sistemas aplicada
- Levantamento de requisitos (RF01–RF09, RNF01–RNF05)
- Casos de uso
- Arquitetura em camadas (interface, otimização, modelo, dados, entrada segura)
- Testes e validação

## Slide 5 — Como funciona (modelo)
- Geração: `kWp × eficiência × clima × seno da posição do sol`
- Saldo: `geração − consumo base`
- Semáforo: verde, amarelo, vermelho
- Otimização gulosa: aparelho de maior potência escolhe primeiro o horário mais barato

## Slide 6 — Demonstração ao vivo (roteiro)
1. Opção 1 — painel do dia e horários verdes/vermelhos
2. Opção 2 — "posso ligar a máquina agora?"
3. Opção 3 — recomendações de horário
4. Opção 4 — relatório antes × depois
5. Opção 5 — cadastrar um aparelho novo na hora (mostra a flexibilidade)

## Slide 7 — Resultados (simulação padrão)
| | Hábito | SolarSync |
|---|---|---|
| Cobertura solar | 22% | 78% |
| Custo diário | R$ 18,06 | R$ 3,57 |

> Destaque: o consumo é o mesmo, só mudou o horário. Valores de simulação, não medições reais.

## Slide 8 — Validação da ideia
- Simulação com cenário padrão
- Teste de usabilidade com colegas (preencher com os resultados reais antes de apresentar)
- Comparação com uma conta de luz real (opcional)

## Slide 9 — Criatividade
- Semáforo de energia
- "Posso ligar agora?" com sugestão do melhor horário
- Economia em R$ por dia, mês e ano

## Slide 10 — Limitações e futuro
- Modelo simplificado, clima manual
- Futuro: previsão do tempo, baterias, créditos de energia, versão web/app

## Slide 11 — Conclusão
"O SolarSync transforma dados simples em decisões práticas: usar o sol quando ele existe e a rede só quando necessário."

## Perguntas que o professor pode fazer (e respostas curtas)
- **Por que C?** Stack livre; C mostra domínio de estruturas, arquivos, validação de entrada e lógica sem depender de bibliotecas.
- **Por que algoritmo guloso?** Simples, rápido e bom o suficiente; o ótimo global exigiria testar todas as combinações.
- **Os números são reais?** São de um modelo simplificado com parâmetros ajustáveis; o objetivo é orientar o comportamento, não medir com precisão de laboratório.
- **O que muda se tiver bateria?** Passa a ser possível armazenar a sobra do dia para usar na ponta; está nos trabalhos futuros.
- **Como validou?** Simulação, testes de entrada inválida, compilação sem avisos e (se feito) teste com usuários.

## Checklist antes de apresentar
- [ ] Compilar e testar no computador que será usado
- [ ] Deixar o terminal com fonte grande e UTF-8
- [ ] Ensaiar a demonstração (menos de 3 minutos)
- [ ] Preencher os resultados do teste de usabilidade, se realizado
