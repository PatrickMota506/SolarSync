/*
 * SolarSync - Gerenciador de energia solar residencial (interface de terminal)
 * Projeto Final - Engenharia de Sistemas
 *
 * O sistema simula a geração dos painéis solares hora a hora, compara com o
 * consumo da casa e responde três perguntas:
 *   1) Quando posso usar MAIS energia?   (sobra solar)
 *   2) Quando devo usar MENOS energia?   (horário de ponta / sem sol)
 *   3) Qual o melhor horário para ligar cada aparelho?
 *
 * Compilar: gcc -Wall -Wextra -o solarsync solarsync.c -lm
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

/* ------------------------------------------------------------------ */
/* Constantes e tipos                                                  */
/* ------------------------------------------------------------------ */
#define HORAS          24
#define MAX_APARELHOS  20
#define NOME_LEN       32
#define ARQUIVO        "dados_solarsync.txt"
#define JANELA_INI     6     /* aparelhos flexíveis só são sugeridos entre 06h... */
#define JANELA_FIM     22    /* ...e 22h (terminando até esse horário)            */
#define LIMIAR_VERDE   0.5   /* kW de sobra para considerar "use mais"            */
#define DIAS_MES       30

#define COR_VERDE   "\033[32m"
#define COR_AMARELO "\033[33m"
#define COR_VERMELHO "\033[31m"
#define COR_NEGRITO "\033[1m"
#define COR_RESET   "\033[0m"

typedef struct {
    char   nome[NOME_LEN];
    double potencia_w;    /* potência em watts                                  */
    double duracao_h;     /* tempo de uso por dia, em horas                     */
    int    flexivel;      /* 1 = pode ser deslocado de horário; 0 = uso contínuo */
    int    habitual;      /* hora em que o usuário costuma ligar (se flexível)  */
} Aparelho;

typedef struct {
    double kwp;           /* potência instalada dos painéis (kWp)               */
    double eficiencia;    /* fator de perdas (inversor, calor, sujeira): 0..1   */
    double tarifa;        /* R$/kWh fora de ponta                               */
    double mult_ponta;    /* multiplicador da tarifa no horário de ponta        */
    int    ponta_ini;     /* hora inicial da ponta                              */
    int    ponta_fim;     /* hora final da ponta (exclusiva)                    */
    int    clima;         /* 0 ensolarado, 1 parcialmente nublado, 2 nublado    */
} Sistema;

typedef struct {
    double consumo, solar, rede, excedente, custo;
} Resultado;

enum { VERDE, AMARELO, VERMELHO };

/* ------------------------------------------------------------------ */
/* Estado global                                                       */
/* ------------------------------------------------------------------ */
static Sistema  sis;
static Aparelho ap[MAX_APARELHOS];
static int      n_ap = 0;

static const char  *NOME_CLIMA[]  = { "Ensolarado", "Parcialmente nublado", "Nublado" };
static const double FATOR_CLIMA[] = { 1.00, 0.55, 0.20 };

/* ------------------------------------------------------------------ */
/* Entrada de dados (robusta contra digitação inválida)                */
/* ------------------------------------------------------------------ */
static void ler_linha(const char *prompt, char *buf, size_t n)
{
    printf("%s", prompt);
    fflush(stdout);
    if (!fgets(buf, (int)n, stdin)) {
        printf("\n");
        exit(0);
    }
    buf[strcspn(buf, "\r\n")] = '\0';
}

static double ler_double(const char *prompt, double mn, double mx)
{
    char buf[64], *fim;
    for (;;) {
        ler_linha(prompt, buf, sizeof buf);
        for (char *p = buf; *p; p++)
            if (*p == ',') *p = '.';
        double v = strtod(buf, &fim);
        if (fim != buf && *fim == '\0' && v >= mn && v <= mx) return v;
        printf("  Valor inválido. Digite um número entre %g e %g.\n", mn, mx);
    }
}

static int ler_int(const char *prompt, int mn, int mx)
{
    char buf[64], *fim;
    for (;;) {
        ler_linha(prompt, buf, sizeof buf);
        long v = strtol(buf, &fim, 10);
        if (fim != buf && *fim == '\0' && v >= mn && v <= mx) return (int)v;
        printf("  Valor inválido. Digite um inteiro entre %d e %d.\n", mn, mx);
    }
}

static void pausar(void)
{
    char buf[8];
    ler_linha("\nPressione ENTER para continuar...", buf, sizeof buf);
}

/* ------------------------------------------------------------------ */
/* Modelo de energia                                                   */
/* ------------------------------------------------------------------ */

/* Geração média (kW) na hora h: curva senoidal entre 06h e 18h. */
static double geracao(int h)
{
    double centro = h + 0.5;
    if (centro < 6.0 || centro > 18.0) return 0.0;
    return sis.kwp * sis.eficiencia * FATOR_CLIMA[sis.clima]
           * sin(M_PI * (centro - 6.0) / 12.0);
}

static int eh_ponta(int h) { return h >= sis.ponta_ini && h < sis.ponta_fim; }

static double tarifa_hora(int h)
{
    return eh_ponta(h) ? sis.tarifa * sis.mult_ponta : sis.tarifa;
}

/* Consumo base (kW): aparelhos de uso contínuo, distribuídos nas 24 h. */
static double base_kw(void)
{
    double total = 0.0;
    for (int i = 0; i < n_ap; i++)
        if (!ap[i].flexivel)
            total += ap[i].potencia_w / 1000.0 * ap[i].duracao_h / HORAS;
    return total;
}

/* Carga (kW) de um aparelho flexível na hora h, se iniciado em 'inicio'. */
static double carga_hora(const Aparelho *a, int inicio, int h)
{
    int n = (int)ceil(a->duracao_h);
    int off = h - inicio;
    if (off < 0 || off >= n) return 0.0;
    double frac = (off == n - 1) ? a->duracao_h - (n - 1) : 1.0;
    return a->potencia_w / 1000.0 * frac;
}

static int status_hora(int h)
{
    double sobra = geracao(h) - base_kw();
    if (sobra >= LIMIAR_VERDE) return VERDE;
    if (eh_ponta(h))           return VERMELHO;
    return AMARELO;
}

static const char *texto_status(int s)
{
    switch (s) {
    case VERDE:    return COR_VERDE    "USE MAIS   (sobra solar)"      COR_RESET;
    case AMARELO:  return COR_AMARELO  "MODERADO   (usa parte da rede)" COR_RESET;
    default:       return COR_VERMELHO "USE MENOS  (ponta, sem sobra)" COR_RESET;
    }
}

/* Custo (R$) de rodar o aparelho a partir de 'inicio', dado o saldo solar residual. */
static double custo_janela(const Aparelho *a, int inicio, const double *residual)
{
    double custo = 0.0;
    for (int h = 0; h < HORAS; h++) {
        double carga = carga_hora(a, inicio, h);
        if (carga <= 0.0) continue;
        double solar = residual[h] > 0.0 ? residual[h] : 0.0;
        if (solar > carga) solar = carga;
        custo += (carga - solar) * tarifa_hora(h);
    }
    return custo;
}

/* Melhor horário de início a partir de 'min_inicio'. Retorna -1 se não houver. */
static int melhor_inicio(const Aparelho *a, const double *residual,
                         int min_inicio, double *custo_out)
{
    int n = (int)ceil(a->duracao_h);
    int melhor = -1;
    double menor = 1e18;
    int ini = min_inicio > JANELA_INI ? min_inicio : JANELA_INI;
    int fim = JANELA_FIM - n;
    if (fim < ini && ini == JANELA_INI) fim = ini;   /* aparelho muito longo */
    for (int s = ini; s <= fim && s + n <= HORAS; s++) {
        double c = custo_janela(a, s, residual);
        if (c < menor - 1e-9) { menor = c; melhor = s; }
    }
    if (custo_out) *custo_out = menor;
    return melhor;
}

static void saldo_inicial(double *residual)
{
    for (int h = 0; h < HORAS; h++) residual[h] = geracao(h) - base_kw();
}

/* Otimiza todos os aparelhos flexíveis (guloso: maior potência primeiro). */
static void otimizar(int *inicio)
{
    double residual[HORAS];
    int ordem[MAX_APARELHOS], k = 0;

    saldo_inicial(residual);
    for (int i = 0; i < n_ap; i++) {
        inicio[i] = -1;
        if (ap[i].flexivel) ordem[k++] = i;
    }
    for (int a = 0; a < k; a++)                    /* ordena por potência (desc.) */
        for (int b = a + 1; b < k; b++)
            if (ap[ordem[b]].potencia_w > ap[ordem[a]].potencia_w) {
                int t = ordem[a]; ordem[a] = ordem[b]; ordem[b] = t;
            }
    for (int j = 0; j < k; j++) {
        int i = ordem[j];
        int s = melhor_inicio(&ap[i], residual, JANELA_INI, NULL);
        if (s < 0) s = ap[i].habitual;
        inicio[i] = s;
        for (int h = 0; h < HORAS; h++)
            residual[h] -= carga_hora(&ap[i], s, h);
    }
}

static void horarios_habituais(int *inicio)
{
    for (int i = 0; i < n_ap; i++)
        inicio[i] = ap[i].flexivel ? ap[i].habitual : -1;
}

/* Simula o dia inteiro para um conjunto de horários de início. */
static Resultado simular(const int *inicio)
{
    Resultado r = {0, 0, 0, 0, 0};
    for (int h = 0; h < HORAS; h++) {
        double carga = base_kw();
        for (int i = 0; i < n_ap; i++)
            if (ap[i].flexivel) carga += carga_hora(&ap[i], inicio[i], h);
        double g = geracao(h);
        double solar = g < carga ? g : carga;
        r.consumo   += carga;
        r.solar     += solar;
        r.rede      += carga - solar;
        r.excedente += g - solar;
        r.custo     += (carga - solar) * tarifa_hora(h);
    }
    return r;
}

/* ------------------------------------------------------------------ */
/* Persistência                                                        */
/* ------------------------------------------------------------------ */
static void padrao(void)
{
    sis = (Sistema){ 5.0, 0.80, 0.90, 2.0, 18, 21, 0 };
    n_ap = 0;
    Aparelho def[] = {
        { "Geladeira",         150.0, 24.0, 0, -1 },
        { "Iluminação e TV",   550.0,  5.0, 0, -1 },
        { "Máquina de lavar",  500.0,  1.5, 1, 19 },
        { "Secadora de roupas",1800.0, 1.0, 1, 20 },
        { "Ferro de passar",  1000.0,  1.0, 1, 20 },
        { "Aquecedor de água",2000.0,  2.0, 1, 18 },
        { "Aspirador de pó",  1000.0,  0.5, 1, 18 },
    };
    for (size_t i = 0; i < sizeof def / sizeof def[0]; i++) ap[n_ap++] = def[i];
}

static void salvar(void)
{
    FILE *f = fopen(ARQUIVO, "w");
    if (!f) { printf("  Não foi possível salvar o arquivo.\n"); return; }
    fprintf(f, "%g;%g;%g;%g;%d;%d;%d\n", sis.kwp, sis.eficiencia, sis.tarifa,
            sis.mult_ponta, sis.ponta_ini, sis.ponta_fim, sis.clima);
    fprintf(f, "%d\n", n_ap);
    for (int i = 0; i < n_ap; i++)
        fprintf(f, "%s;%g;%g;%d;%d\n", ap[i].nome, ap[i].potencia_w,
                ap[i].duracao_h, ap[i].flexivel, ap[i].habitual);
    fclose(f);
}

static int carregar(void)
{
    FILE *f = fopen(ARQUIVO, "r");
    char linha[160];
    Sistema s;
    int n;
    if (!f) return 0;
    if (!fgets(linha, sizeof linha, f) ||
        sscanf(linha, "%lf;%lf;%lf;%lf;%d;%d;%d", &s.kwp, &s.eficiencia, &s.tarifa,
               &s.mult_ponta, &s.ponta_ini, &s.ponta_fim, &s.clima) != 7 ||
        s.clima < 0 || s.clima > 2 ||
        !fgets(linha, sizeof linha, f) || sscanf(linha, "%d", &n) != 1 ||
        n < 0 || n > MAX_APARELHOS) {
        fclose(f);
        return 0;
    }
    sis = s;
    n_ap = 0;
    while (n_ap < n && fgets(linha, sizeof linha, f)) {
        Aparelho a;
        if (sscanf(linha, "%31[^;];%lf;%lf;%d;%d", a.nome, &a.potencia_w,
                   &a.duracao_h, &a.flexivel, &a.habitual) == 5)
            ap[n_ap++] = a;
    }
    fclose(f);
    return 1;
}

/* ------------------------------------------------------------------ */
/* Telas                                                               */
/* ------------------------------------------------------------------ */
static void linha(void)
{
    printf("------------------------------------------------------------------------------\n");
}

static void cabecalho(const char *titulo)
{
    printf("\n" COR_NEGRITO "== %s ==" COR_RESET "\n", titulo);
}

static void tela_painel(void)
{
    double pico = sis.kwp * sis.eficiencia;
    cabecalho("PAINEL DO DIA - hora a hora");
    printf("Clima: %s | Painéis: %.1f kWp | Consumo base: %.2f kW\n",
           NOME_CLIMA[sis.clima], sis.kwp, base_kw());
    linha();
    printf("Hora   Geração  Base    Saldo   Tarifa  Geração (gráfico)\n");
    linha();
    for (int h = 0; h < HORAS; h++) {
        double g = geracao(h), saldo = g - base_kw();
        int barras = pico > 0 ? (int)(g / pico * 24.0 + 0.5) : 0;
        const char *cor = status_hora(h) == VERDE ? COR_VERDE
                        : status_hora(h) == VERMELHO ? COR_VERMELHO : COR_AMARELO;
        printf("%02d:00  %5.2f   %5.2f  %+6.2f  R$%.2f  %s", h, g, base_kw(), saldo,
               tarifa_hora(h), cor);
        for (int b = 0; b < barras; b++) putchar('#');
        printf(COR_RESET "%s\n", eh_ponta(h) ? "  <ponta>" : "");
    }
    linha();
    printf(COR_VERDE "Verde" COR_RESET " = use mais | " COR_AMARELO "Amarelo" COR_RESET
           " = moderado | " COR_VERMELHO "Vermelho" COR_RESET " = use menos\n");

    /* resumo dos melhores/piores períodos */
    printf("\nHorários VERDES (use mais): ");
    int achou = 0;
    for (int h = 0; h < HORAS; h++)
        if (status_hora(h) == VERDE) { printf("%02dh ", h); achou = 1; }
    if (!achou) printf("nenhum hoje (geração baixa)");
    printf("\nHorários VERMELHOS (use menos): ");
    achou = 0;
    for (int h = 0; h < HORAS; h++)
        if (status_hora(h) == VERMELHO) { printf("%02dh ", h); achou = 1; }
    if (!achou) printf("nenhum");
    printf("\n");
}

static void listar_aparelhos(void)
{
    cabecalho("APARELHOS CADASTRADOS");
    printf(" #  Potência  Horas/dia  Tipo        Hábito  Nome\n");
    linha();
    for (int i = 0; i < n_ap; i++) {
        printf("%2d  %6.0f W  %7.1f    %-10s  ", i + 1, ap[i].potencia_w,
               ap[i].duracao_h, ap[i].flexivel ? "flexível" : "contínuo");
        if (ap[i].flexivel) printf("%02dh    ", ap[i].habitual);
        else                printf("--     ");
        printf("%s\n", ap[i].nome);
    }
}

static void tela_agora(void)
{
    time_t t = time(NULL);
    struct tm *lt = localtime(&t);
    int h = lt->tm_hour;

    cabecalho("SEMÁFORO DE ENERGIA - agora");
    printf("Hora atual: %02d:%02d | Clima: %s\n", h, lt->tm_min, NOME_CLIMA[sis.clima]);
    printf("Geração agora: %.2f kW | Consumo base: %.2f kW | Saldo: %+.2f kW\n",
           geracao(h), base_kw(), geracao(h) - base_kw());
    printf("Situação: %s\n", texto_status(status_hora(h)));

    int prox_verde = -1, prox_vermelho = -1;
    for (int d = 1; d < HORAS; d++) {
        int hh = (h + d) % HORAS;
        if (prox_verde < 0 && status_hora(hh) == VERDE) prox_verde = hh;
        if (prox_vermelho < 0 && status_hora(hh) == VERMELHO) prox_vermelho = hh;
    }
    if (prox_verde >= 0)    printf("Próxima janela para usar mais:  %02d:00\n", prox_verde);
    if (prox_vermelho >= 0) printf("Próximo período para evitar:    %02d:00\n", prox_vermelho);

    printf("\nQuer saber se pode ligar um aparelho agora? (0 = voltar)\n");
    listar_aparelhos();
    int op = ler_int("\nEscolha o aparelho: ", 0, n_ap);
    if (op == 0) return;
    const Aparelho *a = &ap[op - 1];

    double kw = a->potencia_w / 1000.0;
    double sobra = geracao(h) - base_kw();
    printf("\n%s consome %.2f kW. ", a->nome, kw);
    if (sobra >= kw)
        printf(COR_VERDE "PODE LIGAR: o sol cobre 100%% do consumo." COR_RESET "\n");
    else if (sobra > 0)
        printf(COR_AMARELO "PARCIAL: o sol cobre %.0f%%, o resto vem da rede." COR_RESET "\n",
               sobra / kw * 100.0);
    else
        printf(COR_VERMELHO "EVITE: sem sobra solar agora (tarifa R$ %.2f/kWh)." COR_RESET "\n",
               tarifa_hora(h));

    if (a->flexivel) {
        double residual[HORAS], c_melhor, c_agora;
        saldo_inicial(residual);
        int melhor = melhor_inicio(a, residual, h > JANELA_INI ? h : JANELA_INI, &c_melhor);
        c_agora = custo_janela(a, h, residual);
        if (melhor >= 0 && melhor != h && c_melhor < c_agora)
            printf("Melhor horário para ligar ainda hoje: %02d:00 (custa R$ %.2f contra R$ %.2f agora).\n",
                   melhor, c_melhor, c_agora);
        else if (melhor == h || c_melhor >= c_agora)
            printf("Agora já é um bom momento para este aparelho.\n");
        else
            printf("Hoje já passou o melhor horário; veja a recomendação de amanhã no menu 3.\n");
    }
}

static void tela_recomendacoes(void)
{
    int otimo[MAX_APARELHOS], hab[MAX_APARELHOS];
    otimizar(otimo);
    horarios_habituais(hab);

    cabecalho("RECOMENDAÇÃO DE HORÁRIOS");
    printf("Aparelho              Seu hábito   Sugerido     Economia/mês\n");
    linha();

    double residual[HORAS];
    saldo_inicial(residual);
    double total = 0.0;
    for (int i = 0; i < n_ap; i++) {
        if (!ap[i].flexivel) continue;
        double c_hab = custo_janela(&ap[i], hab[i], residual);
        double c_ot  = custo_janela(&ap[i], otimo[i], residual);
        double eco = (c_hab - c_ot) * DIAS_MES;
        if (eco < 0) eco = 0;
        total += eco;
        int n = (int)ceil(ap[i].duracao_h);
        printf("%-20s  %02dh-%02dh      " COR_VERDE "%02dh-%02dh" COR_RESET "      R$ %6.2f\n",
               ap[i].nome, hab[i], hab[i] + n, otimo[i], otimo[i] + n, eco);
    }
    linha();
    printf("Economia estimada somando os aparelhos: R$ %.2f por mês\n", total);
    printf("(cada aparelho é comparado de forma isolada; veja o menu 4 para o total do dia)\n");
}

static void tela_relatorio(void)
{
    int hab[MAX_APARELHOS], otimo[MAX_APARELHOS];
    horarios_habituais(hab);
    otimizar(otimo);
    Resultado a = simular(hab), b = simular(otimo);

    cabecalho("RELATÓRIO DE ECONOMIA (1 dia simulado)");
    printf("                       Hábito atual    Com SolarSync\n");
    linha();
    printf("Consumo total          %8.2f kWh    %8.2f kWh\n", a.consumo, b.consumo);
    printf("Energia solar usada    %8.2f kWh    %8.2f kWh\n", a.solar, b.solar);
    printf("Energia da rede        %8.2f kWh    %8.2f kWh\n", a.rede, b.rede);
    printf("Sobra não aproveitada  %8.2f kWh    %8.2f kWh\n", a.excedente, b.excedente);
    printf("Cobertura solar        %7.1f %%     %7.1f %%\n",
           a.consumo > 0 ? a.solar / a.consumo * 100 : 0,
           b.consumo > 0 ? b.solar / b.consumo * 100 : 0);
    printf("Custo na conta         R$ %7.2f     R$ %7.2f\n", a.custo, b.custo);
    linha();
    printf(COR_VERDE "Economia: R$ %.2f por dia  |  R$ %.2f por mês  |  R$ %.2f por ano"
           COR_RESET "\n", a.custo - b.custo, (a.custo - b.custo) * DIAS_MES,
           (a.custo - b.custo) * 365);
    printf("Geração total do dia: %.2f kWh\n", a.solar + a.excedente);
    printf("\nObservação: a sobra não aproveitada não gera crédito neste modelo (estimativa conservadora).\n");
}

static void tela_aparelhos(void)
{
    for (;;) {
        listar_aparelhos();
        printf("\n1) Adicionar  2) Remover  0) Voltar\n");
        int op = ler_int("Opção: ", 0, 2);
        if (op == 0) return;
        if (op == 1) {
            if (n_ap >= MAX_APARELHOS) { printf("  Limite de aparelhos atingido.\n"); continue; }
            Aparelho a;
            ler_linha("Nome: ", a.nome, sizeof a.nome);
            for (char *p = a.nome; *p; p++) if (*p == ';') *p = ' ';
            if (a.nome[0] == '\0') { printf("  Nome vazio, cancelado.\n"); continue; }
            a.potencia_w = ler_double("Potência (W): ", 1, 20000);
            a.duracao_h  = ler_double("Horas de uso por dia: ", 0.1, 24);
            a.flexivel   = ler_int("Pode mudar de horário? (1=sim, 0=não/contínuo): ", 0, 1);
            a.habitual   = -1;
            if (a.flexivel) {
                int n = (int)ceil(a.duracao_h);
                a.habitual = ler_int("Hora em que você costuma ligar (0-23): ", 0, 24 - n > 23 ? 23 : 24 - n);
            }
            ap[n_ap++] = a;
        } else {
            if (n_ap == 0) continue;
            int k = ler_int("Número do aparelho a remover (0 = cancelar): ", 0, n_ap);
            if (k == 0) continue;
            for (int i = k - 1; i < n_ap - 1; i++) ap[i] = ap[i + 1];
            n_ap--;
        }
    }
}

static void tela_config(void)
{
    cabecalho("CONFIGURAÇÃO DO SISTEMA");
    printf("Atual: %.1f kWp | eficiência %.0f%% | tarifa R$ %.2f | ponta %02dh-%02dh (x%.1f) | %s\n",
           sis.kwp, sis.eficiencia * 100, sis.tarifa, sis.ponta_ini, sis.ponta_fim,
           sis.mult_ponta, NOME_CLIMA[sis.clima]);
    printf("\n1) Potência dos painéis  2) Eficiência  3) Tarifa  4) Horário de ponta\n"
           "5) Clima de hoje         6) Restaurar padrão  0) Voltar\n");
    switch (ler_int("Opção: ", 0, 6)) {
    case 1: sis.kwp = ler_double("Potência instalada (kWp, ex. 5): ", 0.1, 100); break;
    case 2: sis.eficiencia = ler_double("Eficiência do sistema em % (ex. 80): ", 30, 100) / 100.0; break;
    case 3: sis.tarifa = ler_double("Tarifa fora de ponta (R$/kWh): ", 0.01, 10); break;
    case 4:
        sis.ponta_ini = ler_int("Início da ponta (0-23): ", 0, 23);
        sis.ponta_fim = ler_int("Fim da ponta (1-24): ", sis.ponta_ini + 1, 24);
        sis.mult_ponta = ler_double("Multiplicador da tarifa na ponta (ex. 2): ", 1, 10);
        break;
    case 5:
        printf("0) Ensolarado  1) Parcialmente nublado  2) Nublado\n");
        sis.clima = ler_int("Clima: ", 0, 2);
        break;
    case 6: padrao(); printf("  Padrão restaurado.\n"); break;
    default: break;
    }
}

/* ------------------------------------------------------------------ */
/* Programa principal                                                  */
/* ------------------------------------------------------------------ */
int main(void)
{
    padrao();
    if (carregar()) printf("Dados anteriores carregados de %s.\n", ARQUIVO);

    for (;;) {
        printf("\n" COR_NEGRITO "=========== SOLARSYNC - Energia solar inteligente ===========" COR_RESET "\n");
        printf(" 1) Painel do dia (use mais / use menos, hora a hora)\n");
        printf(" 2) Semáforo agora / posso ligar este aparelho?\n");
        printf(" 3) Melhores horários para cada aparelho\n");
        printf(" 4) Relatório de economia\n");
        printf(" 5) Aparelhos da casa\n");
        printf(" 6) Configurar sistema e clima\n");
        printf(" 0) Salvar e sair\n");
        switch (ler_int("Opção: ", 0, 6)) {
        case 1: tela_painel();        pausar(); break;
        case 2: tela_agora();         pausar(); break;
        case 3: tela_recomendacoes(); pausar(); break;
        case 4: tela_relatorio();     pausar(); break;
        case 5: tela_aparelhos();     break;
        case 6: tela_config();        break;
        case 0: salvar(); printf("Dados salvos. Até a próxima!\n"); return 0;
        }
    }
}
