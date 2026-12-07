// Análises: receitas vs gastos no período, gastos por categoria, confiança da IA
// e destaques calculados a partir dos próprios lançamentos da conta ativa.
//
// Os destaques substituem as "recomendações" fixas que existiam antes (texto de
// exemplo como "Reduza delivery em 15%"), que apareciam iguais para qualquer usuário.
import { useMemo, useState } from "react";
import type { ApexOptions } from "apexcharts";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, BarChart3, Inbox, PiggyBank, Sparkles,
  TrendingDown, TrendingUp,
} from "lucide-react";
import Chart from "react-apexcharts";

import { useTransacoes } from "@/hooks/use-transacoes";
import { useCategorias } from "@/hooks/use-categorias";
import { useContaSelecionada } from "@/context/ContaSelecionadaContext";
import { useResumoPeriodo } from "@/hooks/use-resumo-periodo";
import {
  descreverPeriodo, filtrarPorIntervalo, getDataReferencia, getIntervaloPeriodo, getIntervaloPeriodoAnterior,
  type Periodo,
} from "@/lib/periodo";
import { formatBRL } from "@/lib/format";
import { contaNosTotais, valorAbsoluto } from "@/lib/transacoes";
import { cn } from "@/lib/utils";
import { ConfidenceBar } from "@/components/ui/confidence-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmentado } from "@/components/ui/segmentado";
import { Skeleton } from "@/components/ui/skeleton";
import { CORES, opcoesBase } from "../charts/chart-theme";
import { AnaliseIaCard } from "../AnaliseIaCard";
import type { Categoria, DataISO, Transacao } from "@/types/api";

const RANGES: Periodo[] = ["Semana", "Mês", "Ano"];
const DIAS_LABEL = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MES_ABREV = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MAX_FATIAS = 6;

interface Bucket {
  chave: string;
  label: string;
}

interface Fatia {
  id: number | string;
  nome: string;
  cor: string;
  total: number;
  pct: number;
}

const isoLocal = (d: Date): DataISO =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Variação percentual inteira; `null` quando não há base de comparação. */
function variacao(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

// Soma receitas/gastos por bucket. `chaveDe` leva a data da transação ao bucket
// ("yyyy-MM-dd" por dia, "yyyy-MM" por mês).
function somarPorBucket(transacoes: Transacao[], buckets: Bucket[], chaveDe: (data: DataISO) => string) {
  const receitas = new Map<string, number>(buckets.map((b) => [b.chave, 0]));
  const gastos = new Map<string, number>(buckets.map((b) => [b.chave, 0]));
  for (const t of transacoes) {
    const chave = chaveDe(t.dataTransacao);
    const alvo = t.tipo === "RECEITA" ? receitas : gastos;
    const atual = alvo.get(chave);
    if (atual !== undefined) alvo.set(chave, atual + valorAbsoluto(t));
  }
  return {
    receitasSerie: buckets.map((b) => Number((receitas.get(b.chave) ?? 0).toFixed(2))),
    gastosSerie: buckets.map((b) => Number((gastos.get(b.chave) ?? 0).toFixed(2))),
    labels: buckets.map((b) => b.label),
  };
}

function bucketsDiarios(inicioStr: DataISO, fimStr: DataISO, range: Periodo): Bucket[] {
  const buckets: Bucket[] = [];
  const fim = new Date(`${fimStr}T12:00:00`);
  for (let d = new Date(`${inicioStr}T12:00:00`); d <= fim; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    buckets.push({
      chave: isoLocal(d),
      label: range === "Semana" ? DIAS_LABEL[d.getDay()] : String(d.getDate()).padStart(2, "0"),
    });
  }
  return buckets;
}

function bucketsMensais(inicioStr: DataISO, fimStr: DataISO): Bucket[] {
  const buckets: Bucket[] = [];
  const [anoIni, mesIni] = inicioStr.split("-").map(Number);
  const [anoFim, mesFim] = fimStr.split("-").map(Number);
  for (let a = anoIni, m = mesIni; a < anoFim || (a === anoFim && m <= mesFim); m === 12 ? (a++, m = 1) : m++) {
    buckets.push({ chave: `${a}-${String(m).padStart(2, "0")}`, label: MES_ABREV[m - 1] });
  }
  return buckets;
}

// ── Gráficos ───────────────────────────────────────────────────────────────
interface GraficoReceitasGastosProps {
  receitas: number[];
  gastos: number[];
  labels: string[];
  range: Periodo;
}

function GraficoReceitasGastos({ receitas, gastos, labels, range }: GraficoReceitasGastosProps) {
  const base = opcoesBase();
  const options: ApexOptions = {
    ...base,
    chart: { ...base.chart, id: "receitas-gastos", type: "bar" },
    colors: [CORES.receita, CORES.gasto],
    plotOptions: {
      bar: {
        columnWidth: range === "Mês" ? "70%" : "55%",
        borderRadius: 4,
        borderRadiusApplication: "end",
      },
    },
    // Espaço de superfície entre barras vizinhas em vez de borda.
    stroke: { show: true, width: 2, colors: ["transparent"] },
    xaxis: {
      ...base.xaxis,
      categories: labels,
      tickAmount: range === "Mês" ? 8 : undefined,
      labels: { ...base.xaxis.labels, rotate: 0 },
    },
    tooltip: { ...base.tooltip, shared: true, intersect: false },
  };

  return (
    <Chart
      type="bar"
      height={240}
      options={options}
      series={[
        { name: "Receitas", data: receitas },
        { name: "Gastos", data: gastos },
      ]}
    />
  );
}

function GraficoCategorias({ fatias, total }: { fatias: Fatia[]; total: number }) {
  const base = opcoesBase();
  const options: ApexOptions = {
    ...base,
    chart: { ...base.chart, id: "gastos-categoria", type: "donut" },
    labels: fatias.map((f) => f.nome),
    colors: fatias.map((f) => f.cor),
    // Anel de superfície separando as fatias.
    stroke: { width: 2, colors: [CORES.superficie] },
    plotOptions: {
      pie: {
        expandOnClick: false,
        donut: {
          size: "72%",
          labels: {
            show: true,
            name: { show: true, fontSize: "12px", color: CORES.textoSuave, offsetY: -4 },
            value: {
              show: true, fontSize: "15px", fontWeight: 800, color: CORES.texto, offsetY: 4,
              formatter: (v: string) => formatBRL(Number(v)),
            },
            total: {
              show: true, showAlways: true, label: "Total", fontSize: "12px", color: CORES.textoSuave,
              formatter: () => formatBRL(total),
            },
          },
        },
      },
    },
    tooltip: { ...base.tooltip, fillSeriesColor: false },
  };

  return <Chart type="donut" height={200} width={200} options={options} series={fatias.map((f) => f.total)} />;
}

// ── Peças da tela ──────────────────────────────────────────────────────────
interface KpiProps {
  label: string;
  valor: number;
  icon: LucideIcon;
  fundo: string;
  cor: string;
  /** Variação contra o período anterior, em %. */
  tendencia: number | null;
  /** Se subir é bom (receitas) ou ruim (gastos). */
  subirEhBom: boolean;
  className?: string;
}

function Kpi({ label, valor, icon: Icon, fundo, cor, tendencia, subirEhBom, className }: KpiProps) {
  const bom = tendencia === null || (subirEhBom ? tendencia >= 0 : tendencia <= 0);
  const Seta = tendencia !== null && tendencia < 0 ? TrendingDown : TrendingUp;
  return (
    <div className={cn("card-soft flex items-center gap-3 p-3.5 lg:p-4", className)}>
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", fundo, cor)}>
        <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-muted-foreground">{label}</p>
        <p className="money text-[16px] font-extrabold text-foreground lg:text-[19px]">
          {valor < 0 ? "−" : ""}{formatBRL(Math.abs(valor))}
        </p>
        <p className={cn("flex items-center gap-1 text-[12px] font-semibold", tendencia === null ? "text-muted-foreground" : bom ? "text-success" : "text-destructive")}>
          {tendencia === null ? (
            "sem comparação"
          ) : (
            <>
              <Seta className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
              {tendencia > 0 ? "+" : ""}{tendencia}%
            </>
          )}
        </p>
      </div>
    </div>
  );
}

interface Destaque {
  icon: LucideIcon;
  tom: "primaria" | "alerta" | "sucesso";
  titulo: string;
  texto: string;
}

const TOM: Record<Destaque["tom"], string> = {
  primaria: "bg-surface-purple text-primary",
  alerta: "bg-surface-pink text-destructive",
  sucesso: "bg-surface-green text-success",
};

// ── Tela ───────────────────────────────────────────────────────────────────
export const AnalyticsScreen = () => {
  const [range, setRange] = useState<Periodo>("Mês");

  const { contaAtual, loadingContas } = useContaSelecionada();
  const { data: transacoes = [], isLoading: loadingTx } = useTransacoes();
  const { data: categorias = [], isLoading: loadingCat } = useCategorias();

  // Transações da conta ativa. Os gráficos usam só as que contam nos totais
  // (confirmadas e não estornadas) — a mesma regra dos KPIs do backend.
  const transacoesDaConta = useMemo(
    () => transacoes.filter((t) => t.contaId === contaAtual?.id),
    [transacoes, contaAtual],
  );

  // Mesma referência da Visão geral: o período que contém o lançamento confirmado
  // mais recente (extratos importados costumam ser de meses anteriores).
  const referencia = useMemo(() => getDataReferencia(transacoesDaConta), [transacoesDaConta]);
  const intervaloAtual = useMemo(() => getIntervaloPeriodo(range, referencia), [range, referencia]);
  const intervaloAnterior = useMemo(() => getIntervaloPeriodoAnterior(range, referencia), [range, referencia]);

  const { data: resumoAtual, isLoading: loadingResumoAtual } = useResumoPeriodo({
    conta: contaAtual, ...intervaloAtual,
  });
  const { data: resumoAnterior, isLoading: loadingResumoAnterior } = useResumoPeriodo({
    conta: contaAtual, inicio: intervaloAnterior.inicio, fim: intervaloAnterior.fim,
  });

  const isLoading = loadingContas || loadingTx || loadingCat || loadingResumoAtual || loadingResumoAnterior;

  const categoriasPorId = useMemo(
    () => new Map<number, Categoria>(categorias.map((c) => [c.id, c])),
    [categorias],
  );

  const efetivasNoPeriodo = useMemo(
    () => filtrarPorIntervalo(transacoesDaConta.filter(contaNosTotais), intervaloAtual.inicio, intervaloAtual.fim),
    [transacoesDaConta, intervaloAtual],
  );

  const { receitasSerie, gastosSerie, labels } = useMemo(() => {
    if (range === "Ano") {
      return somarPorBucket(efetivasNoPeriodo, bucketsMensais(intervaloAtual.inicio, intervaloAtual.fim),
        (data) => data.slice(0, 7));
    }
    return somarPorBucket(efetivasNoPeriodo, bucketsDiarios(intervaloAtual.inicio, intervaloAtual.fim, range),
      (data) => data);
  }, [range, efetivasNoPeriodo, intervaloAtual]);

  const totalReceitas = Number(resumoAtual?.totalReceitas ?? 0);
  const totalGastos = Number(resumoAtual?.totalGastos ?? 0);
  const sobra = totalReceitas - totalGastos;
  const sobraPct = totalReceitas > 0 ? Math.round((sobra / totalReceitas) * 100) : null;

  const receitasTrend = resumoAnterior ? variacao(totalReceitas, Number(resumoAnterior.totalReceitas ?? 0)) : null;
  const gastosTrend = resumoAnterior ? variacao(totalGastos, Number(resumoAnterior.totalGastos ?? 0)) : null;
  const sobraAnterior = resumoAnterior
    ? Number(resumoAnterior.totalReceitas ?? 0) - Number(resumoAnterior.totalGastos ?? 0)
    : 0;
  const sobraTrend = resumoAnterior ? variacao(sobra, Math.abs(sobraAnterior) || 0) : null;

  // Gastos por categoria-mãe, em valor absoluto (na categoria genérica o gasto vem
  // negativo). Acima de MAX_FATIAS o resto vira uma fatia "Outras categorias".
  const fatias = useMemo<Fatia[]>(() => {
    const porCat = new Map<number | string, Omit<Fatia, "pct">>();
    for (const t of efetivasNoPeriodo.filter((x) => x.tipo === "GASTO")) {
      const cat = t.categoriaId != null ? categoriasPorId.get(t.categoriaId) : undefined;
      const mae = cat?.parentId != null ? categoriasPorId.get(cat.parentId) : undefined;
      const catRef = mae ?? cat;
      const chave = catRef?.id ?? "sem-categoria";
      const atual = porCat.get(chave) ?? {
        id: chave,
        nome: catRef?.nome ?? "Sem categoria",
        cor: catRef?.corHex ?? CORES.semCategoria,
        total: 0,
      };
      atual.total += valorAbsoluto(t);
      porCat.set(chave, atual);
    }

    const ordenadas = Array.from(porCat.values()).sort((a, b) => b.total - a.total);
    const principais = ordenadas.slice(0, MAX_FATIAS);
    const resto = ordenadas.slice(MAX_FATIAS).reduce((acc, c) => acc + c.total, 0);
    if (resto > 0) {
      principais.push({ id: "outras", nome: "Outras categorias", cor: CORES.semCategoria, total: resto });
    }
    const total = principais.reduce((acc, c) => acc + c.total, 0) || 1;
    return principais.map((c) => ({ ...c, total: Number(c.total.toFixed(2)), pct: (c.total / total) * 100 }));
  }, [efetivasNoPeriodo, categoriasPorId]);

  const totalGastosCat = fatias.reduce((acc, f) => acc + f.total, 0);

  // Média só entre lançamentos que a IA classificou (os manuais não têm confiança).
  const comConfianca = transacoesDaConta.filter(
    (t): t is Transacao & { confiancaIa: number } => t.confiancaIa != null,
  );
  const confiancaMedia = comConfianca.reduce((acc, t) => acc + t.confiancaIa, 0) / (comConfianca.length || 1);
  const autoClassificadas = comConfianca.filter((t) => t.confiancaIa >= 95 && t.statusRevisao === "CONFIRMADA").length;
  const pendentesRevisao = transacoesDaConta.filter((t) => t.statusRevisao === "PENDENTE_REVISAO").length;

  // Destaques calculados dos números acima — nada de texto de exemplo.
  const destaques = useMemo<Destaque[]>(() => {
    const lista: Destaque[] = [];
    if (totalReceitas > 0 || totalGastos > 0) {
      lista.push(
        sobra >= 0
          ? {
              icon: PiggyBank, tom: "sucesso", titulo: `Sobrou ${formatBRL(sobra)}`,
              texto: sobraPct !== null ? `${sobraPct}% do que entrou ficou na conta.` : "Sem receitas no período.",
            }
          : {
              icon: AlertTriangle, tom: "alerta", titulo: `Gastos passaram as receitas`,
              texto: `Faltaram ${formatBRL(Math.abs(sobra))} para fechar o período no positivo.`,
            },
      );
    }
    if (gastosTrend !== null && Math.abs(gastosTrend) >= 10) {
      lista.push(
        gastosTrend > 0
          ? { icon: TrendingUp, tom: "alerta", titulo: `Gastos subiram ${gastosTrend}%`, texto: "Em relação ao período anterior." }
          : { icon: TrendingDown, tom: "sucesso", titulo: `Gastos caíram ${Math.abs(gastosTrend)}%`, texto: "Em relação ao período anterior." },
      );
    }
    const maior = fatias[0];
    if (maior && maior.id !== "outras") {
      lista.push({
        icon: BarChart3, tom: "primaria", titulo: `Maior gasto: ${maior.nome}`,
        texto: `${formatBRL(maior.total)} · ${maior.pct.toFixed(0)}% dos gastos do período.`,
      });
    }
    if (pendentesRevisao > 0) {
      lista.push({
        icon: Inbox, tom: "primaria", titulo: `${pendentesRevisao} lançamento(s) para revisar`,
        texto: "Eles só entram nos totais depois de confirmados, em Extratos.",
      });
    }
    return lista.slice(0, 3);
  }, [totalReceitas, totalGastos, sobra, sobraPct, gastosTrend, fatias, pendentesRevisao]);

  if (isLoading) {
    return (
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <Skeleton className="h-12 w-48 rounded-xl" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={cn("h-24 rounded-2xl", i === 2 && "col-span-2 lg:col-span-1")} />)}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!contaAtual) {
    return (
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-6xl">
          <h1 className="text-[24px] font-extrabold tracking-tight text-foreground lg:text-[28px]">Análises</h1>
          <div className="card-soft mt-5 p-6">
            <EmptyState
              icon={BarChart3}
              title="Nenhuma conta vinculada"
              description="Vincule uma conta na Visão geral para ver suas análises."
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-scroll">
      <div className="mx-auto w-full max-w-6xl space-y-5 lg:space-y-7">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">
              Análises
            </h1>
            <p className="mt-0.5 text-[13px] text-muted-foreground first-letter:uppercase">
              {descreverPeriodo(range, intervaloAtual)} · variação contra o período anterior
            </p>
          </div>
          <Segmentado opcoes={RANGES} value={range} onChange={setRange} rotulo="Período da análise" className="self-start sm:self-auto" />
        </header>

        <section aria-label="Totais do período" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Kpi label="Receitas" valor={totalReceitas} icon={ArrowUpRight} fundo="bg-surface-green" cor="text-success"
            tendencia={receitasTrend} subirEhBom />
          <Kpi label="Gastos" valor={totalGastos} icon={ArrowDownLeft} fundo="bg-surface-pink" cor="text-destructive"
            tendencia={gastosTrend} subirEhBom={false} />
          <Kpi label="Sobra" valor={sobra} icon={PiggyBank} fundo="bg-surface-purple" cor="text-primary"
            tendencia={sobraTrend} subirEhBom className="col-span-2 lg:col-span-1" />
        </section>

        <AnaliseIaCard
          contaId={contaAtual.id}
          inicio={intervaloAtual.inicio}
          fim={intervaloAtual.fim}
        />

        <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
          <section className="card-soft p-4 lg:p-6" aria-labelledby="titulo-rxg">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div>
                <h2 id="titulo-rxg" className="section-label">Receitas vs gastos</h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {range === "Ano" ? "Por mês, no ano" : range === "Mês" ? "Por dia, no mês" : "Por dia, últimos 7 dias"}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[12px]">
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: CORES.receita }} /> Receitas
                </span>
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: CORES.gasto }} /> Gastos
                </span>
              </div>
            </div>
            <div className="-mx-1 mt-2">
              <GraficoReceitasGastos receitas={receitasSerie} gastos={gastosSerie} labels={labels} range={range} />
            </div>
          </section>

          <section className="card-soft p-4 lg:p-6" aria-labelledby="titulo-cat">
            <h2 id="titulo-cat" className="section-label">Gastos por categoria</h2>
            {fatias.length === 0 ? (
              <div className="mt-4">
                <EmptyState icon={Inbox} title="Sem gastos confirmados" description="Nenhum gasto entrou nos totais neste período." />
              </div>
            ) : (
              <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
                <div className="shrink-0">
                  <GraficoCategorias fatias={fatias} total={totalGastosCat} />
                </div>
                <ul className="w-full flex-1 space-y-2.5">
                  {fatias.map((c) => (
                    <li key={c.id} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.cor }} aria-hidden="true" />
                      <span className="flex-1 truncate text-[13px] font-medium text-foreground">{c.nome}</span>
                      <span className="money text-[12px] text-muted-foreground">{formatBRL(c.total)}</span>
                      <span className="w-10 text-right text-[12px] font-semibold tabular-nums text-foreground">
                        {c.pct.toFixed(0)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
          <section className="card-soft space-y-3 p-4 lg:p-6" aria-labelledby="titulo-ia">
            <div>
              <h2 id="titulo-ia" className="section-label flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} aria-hidden="true" /> Acuracidade da IA
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                Confiança média nos lançamentos importados. A partir de 95% o lançamento é confirmado
                automaticamente{autoClassificadas > 0 ? ` — ${autoClassificadas} até agora` : ""}.
              </p>
            </div>
            {comConfianca.length > 0 ? (
              <ConfidenceBar value={confiancaMedia} label="Confiança média" />
            ) : (
              <p className="text-[12px] font-medium text-muted-foreground">Nenhum extrato importado nesta conta ainda.</p>
            )}
          </section>

          <section className="lg:col-span-2" aria-labelledby="titulo-destaques">
            <h2 id="titulo-destaques" className="section-label mb-2">Destaques do período</h2>
            {destaques.length === 0 ? (
              <div className="card-soft p-4">
                <p className="text-[13px] text-muted-foreground">Sem movimentação confirmada neste período.</p>
              </div>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 lg:gap-3">
                {destaques.map((d) => {
                  const Icon = d.icon;
                  return (
                    <li key={d.titulo} className="card-soft flex gap-3 p-3.5">
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", TOM[d.tom])}>
                        <Icon className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold leading-tight text-foreground">{d.titulo}</p>
                        <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{d.texto}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
