# SolarSync

**Use a energia do sol na hora certa.**

Sistema em C (padrão C99) com interface de terminal para orientar o consumo de energia em residências com painéis solares. O programa simula a geração solar hora a hora, compara com o consumo base da casa e recomenda os melhores horários para ligar aparelhos flexíveis, reduzindo o gasto na conta de luz sem diminuir o uso.

Projeto Final da disciplina **Engenharia de Sistemas**.

## Principais recursos

- **Painel do dia (hora a hora):** exibe geração solar, consumo base, saldo, tarifa e gráfico em barras no terminal com semáforo em cores ANSI (**verde** = use mais, **amarelo** = moderado, **vermelho** = use menos).
- **Semáforo agora:** lê o relógio do computador, mostra a situação da hora atual, indica as próximas janelas verde e vermelha e responde se um aparelho específico pode ser ligado no momento.
- **Melhores horários:** usa um algoritmo guloso (ordenando os aparelhos flexíveis da maior para a menor potência) para sugerir o horário de menor custo para cada equipamento.
- **Relatório de economia:** compara o cenário de hábito atual com o cenário otimizado em kWh, cobertura solar e custo diário, mensal e anual.
- **Cadastro e persistência:** permite adicionar ou remover aparelhos, ajustar potência dos painéis (kWp), eficiência, tarifa, horário de ponta e clima, salvando tudo automaticamente em `dados_solarsync.txt`.

## Resultados na simulação padrão

Cenário de referência (5 kWp, eficiência de 80%, tarifa de R$ 0,90/kWh, ponta das 18h às 21h com tarifa dobrada, dia ensolarado e 5 aparelhos flexíveis):

| Indicador | Hábito atual | Com SolarSync |
|---|---:|---:|
| Consumo total | 14,40 kWh | 14,40 kWh |
| Energia solar usada | 3,18 kWh | 11,22 kWh |
| Cobertura solar | 22,0% | 78,0% |
| Custo diário | R$ 18,06 | R$ 3,57 |

*Nota: os números acima vêm de uma simulação com parâmetros de exemplo para orientar o horário de uso, não de medições reais.*

## Como compilar e executar

Requisitos: compilador C (GCC ou compatível) e terminal com suporte a UTF-8 e cores ANSI.

**Linux / macOS / WSL (com `make`):**

```bash
make
./solarsync
```

**Sem `make`:**

```bash
gcc -Wall -Wextra -std=c99 -O2 -o solarsync solarsync.c -lm
./solarsync
```

**Windows (MinGW):**

```bash
gcc -std=c99 -O2 -o solarsync.exe solarsync.c -lm
chcp 65001
solarsync.exe
```

Para detalhes completos de uso de cada opção do menu e solução de problemas, consulte o [Manual do Usuário](MANUAL.md).

## Estrutura e documentos do projeto

| Arquivo | Descrição |
|---|---|
| [`solarsync.c`](solarsync.c) | Código-fonte principal em C99 (interface, otimização, modelo de energia, persistência e validação de entrada) |
| [`DOCUMENTACAO.md`](DOCUMENTACAO.md) | Documentação técnica completa: requisitos (RF01–RF09, RNF01–RNF05), casos de uso, arquitetura, modelo matemático, algoritmo e testes |
| [`MANUAL.md`](MANUAL.md) | Manual do usuário com instruções de compilação, uso passo a passo de cada tela e perguntas frequentes |
| [`APRESENTACAO.md`](APRESENTACAO.md) | Roteiro da apresentação individual (11 slides, demonstração ao vivo e perguntas prováveis) |
| [`MARKETING.md`](MARKETING.md) | Material opcional de divulgação (pitch de 30 segundos, mensagens e ideias de peças) |
| `Makefile` | Automação de compilação do executável |
