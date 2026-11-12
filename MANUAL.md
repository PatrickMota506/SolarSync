# SolarSync — Manual do Usuário

## 1. O que é

O SolarSync diz **quando usar mais energia** (sobra de sol), **quando usar menos** (horário caro e sem sol) e **qual o melhor horário para ligar cada aparelho**, para você gastar menos na conta de luz.

## 2. Requisitos

- Compilador C (GCC ou compatível)
- Terminal com suporte a cores ANSI (Linux, macOS, Windows Terminal, WSL ou Git Bash)
- Terminal configurado em UTF-8 para exibir acentos

## 3. Instalação e execução

**Linux / macOS / WSL:**
```bash
cd solarsync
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
solarsync.exe
```
Se os acentos aparecerem errados, rode `chcp 65001` antes.

## 4. Primeiro uso

Ao abrir pela primeira vez, o sistema já vem com valores de exemplo:
painéis de 5 kWp, tarifa de R$ 0,90/kWh, horário de ponta das 18h às 21h (tarifa x2) e sete aparelhos de uma casa comum. Você pode testar tudo sem configurar nada e depois ajustar para a sua realidade.

## 5. Menu principal

```
=========== SOLARSYNC - Energia solar inteligente ===========
 1) Painel do dia (use mais / use menos, hora a hora)
 2) Semáforo agora / posso ligar este aparelho?
 3) Melhores horários para cada aparelho
 4) Relatório de economia
 5) Aparelhos da casa
 6) Configurar sistema e clima
 0) Salvar e sair
```
Digite o número e pressione ENTER.

### 5.1 Opção 1 — Painel do dia
Mostra uma tabela hora a hora com:
- **Geração**: quanto os painéis produzem (kW)
- **Base**: consumo contínuo da casa (geladeira, iluminação etc.)
- **Saldo**: geração menos base (positivo = sobra de sol)
- **Tarifa**: preço do kWh naquela hora
- **Gráfico**: barras proporcionais à geração

Cores:
| Cor | Significado |
|---|---|
| Verde | **Use mais** — há sobra de energia solar |
| Amarelo | **Moderado** — parte da energia vem da rede |
| Vermelho | **Use menos** — horário de ponta e sem sobra de sol |

No final aparece a lista de horários verdes e vermelhos do dia.

### 5.2 Opção 2 — Semáforo agora
Usa o relógio do computador e mostra:
- a situação da hora atual,
- a próxima janela boa para consumir e o próximo período a evitar.

Depois você pode escolher um aparelho e o sistema responde:
- **PODE LIGAR** — o sol cobre 100% do consumo;
- **PARCIAL** — o sol cobre uma parte, o resto vem da rede;
- **EVITE** — sem sobra solar agora.

Se o aparelho for flexível, o sistema também informa o melhor horário para ligá-lo ainda hoje.

### 5.3 Opção 3 — Melhores horários
Tabela com o horário em que você costuma ligar cada aparelho, o horário sugerido e a economia mensal estimada.

### 5.4 Opção 4 — Relatório de economia
Compara um dia com seu hábito atual e um dia seguindo as recomendações: consumo, energia solar usada, energia da rede, cobertura solar, custo e economia por dia, mês e ano.

### 5.5 Opção 5 — Aparelhos da casa
Lista os aparelhos e permite **adicionar** ou **remover**. Para cada aparelho informe:
| Campo | Exemplo |
|---|---|
| Nome | Ar-condicionado |
| Potência (W) | 1200 (está na etiqueta do aparelho) |
| Horas de uso por dia | 3 |
| Pode mudar de horário? | 1 = sim, 0 = não (uso contínuo) |
| Hora em que costuma ligar | 19 (só para aparelhos flexíveis) |

**Dica:** geladeira, roteador e iluminação são *contínuos* (0). Máquina de lavar, secadora, ferro, aquecedor de água e aspirador são *flexíveis* (1).

### 5.6 Opção 6 — Configurar sistema e clima
| Item | O que informar |
|---|---|
| Potência dos painéis | kWp da instalação (consta no projeto do instalador) |
| Eficiência | % de aproveitamento real, normalmente entre 70% e 85% |
| Tarifa | R$/kWh da sua conta de luz |
| Horário de ponta | início, fim e multiplicador da tarifa (se sua conta não tem ponta, use multiplicador 1) |
| Clima de hoje | ensolarado, parcialmente nublado ou nublado |
| Restaurar padrão | volta aos valores de exemplo |

### 5.7 Opção 0 — Salvar e sair
Grava tudo em `dados_solarsync.txt` (na pasta onde o programa foi executado). Ao abrir de novo, os dados são carregados sozinhos.

## 6. Exemplo de uso rápido

1. Execute `./solarsync`.
2. Escolha **6** → **5** e informe o clima de hoje.
3. Escolha **1** para ver os melhores e piores horários.
4. Escolha **3** para saber quando ligar a máquina de lavar.
5. Escolha **4** para ver quanto você economiza.
6. Escolha **0** para sair.

## 7. Perguntas frequentes

**O sistema muda meu consumo total?**
Não. Ele só sugere mudar o *horário* de aparelhos flexíveis. O total em kWh é o mesmo.

**Por que digitei um valor e ele pediu de novo?**
O programa valida as entradas. Digite apenas números dentro da faixa mostrada. Vírgula ou ponto decimal funcionam.

**Os valores são reais?**
São estimativas de um modelo simplificado. Para resultados mais próximos da realidade, use os dados da sua instalação e da sua conta de luz.

**O arquivo de dados ficou com problema.**
Apague `dados_solarsync.txt`. O sistema volta aos valores padrão.

**Como zerar tudo?**
Opção 6 → 6 (restaurar padrão), ou `make clean`.

## 8. Solução de problemas

| Problema | Solução |
|---|---|
| `undefined reference to sin` | Compile com `-lm` no final do comando |
| Aparecem códigos estranhos como `[32m` | Terminal sem suporte a ANSI; use outro terminal (Windows Terminal, WSL) |
| Acentos quebrados | Configure o terminal para UTF-8 |
| `Permission denied` ao executar | `chmod +x solarsync` |
