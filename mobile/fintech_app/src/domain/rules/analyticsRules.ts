import {
  formatMesAno,
  formatMesCurto,
  parseISODate,
  toISODate,
  type PeriodoFiltro,
} from "../../core/utils/date";
import type { Categoria, Transacao } from "../entities";
import { MIN_DIAS_EVOLUCAO_SALDO, round2 } from "./saldoRules";
import { contaNosTotais, valorAbsoluto } from "./transacaoRules";

export interface IncomeExpenseBucketData {
  label: string;
  detailLabel: string;
  receitas: number;
  gastos: number;
  quantidade: number;
}

export interface IncomeExpenseSeriesResult {
  suficiente: boolean;
  buckets: IncomeExpenseBucketData[];
  diasDistintos: number;
  totalReceitas: number;
  totalGastos: number;
  totalTransacoes: number;
}

export interface CategoryExpenseSliceData {
  id: number;
  label: string;
  value: number;
  color: string;
  quantidade: number;
  ticketMedio: number;
}

const DIAS_SEMANA_CURTO = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
const DIAS_SEMANA_COMPLETO = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

export function filtrarTransacoesNoPeriodo(
  transacoes: Transacao[],
  inicio: string,
  fim: string,
): Transacao[] {
  return transacoes.filter((t) => {
    if (!contaNosTotais(t)) return false;
    const dataIso = t.dataTransacao?.slice(0, 10);
    if (!dataIso || !/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) return false;
    return dataIso >= inicio && dataIso <= fim;
  });
}

/**
 * Monta a série real de Receitas vs. Gastos para a tela de Análises.
 * Usa exatamente a mesma regra de suficiência do gráfico da tela de Overview:
 * exige lançamentos confirmados em pelo menos `MIN_DIAS_EVOLUCAO_SALDO` (2) dias distintos.
 * Nunca gera dados fictícios ou valores de fallback.
 */
export function construirSerieReceitasGastos(
  transacoes: Transacao[],
  periodo: PeriodoFiltro,
  intervalo: { inicio: string; fim: string },
): IncomeExpenseSeriesResult {
  const validas = filtrarTransacoesNoPeriodo(transacoes, intervalo.inicio, intervalo.fim);

  const diasDistintosSet = new Set<string>();
  let totalReceitas = 0;
  let totalGastos = 0;

  for (const t of validas) {
    const dataIso = t.dataTransacao.slice(0, 10);
    diasDistintosSet.add(dataIso);
    const val = valorAbsoluto(t);
    if (t.tipo === "RECEITA") {
      totalReceitas = round2(totalReceitas + val);
    } else {
      totalGastos = round2(totalGastos + val);
    }
  }

  const diasDistintos = diasDistintosSet.size;
  if (diasDistintos < MIN_DIAS_EVOLUCAO_SALDO) {
    return {
      suficiente: false,
      buckets: [],
      diasDistintos,
      totalReceitas,
      totalGastos,
      totalTransacoes: validas.length,
    };
  }

  const buckets =
    periodo === "semana"
      ? construirBucketsSemana(validas, intervalo.inicio)
      : periodo === "mes"
        ? construirBucketsMes(validas, intervalo.inicio, intervalo.fim)
        : construirBucketsAno(validas, intervalo.fim);

  return {
    suficiente: true,
    buckets,
    diasDistintos,
    totalReceitas,
    totalGastos,
    totalTransacoes: validas.length,
  };
}

function construirBucketsSemana(
  transacoes: Transacao[],
  inicioIso: string,
): IncomeExpenseBucketData[] {
  const inicio = parseISODate(inicioIso);
  const buckets: IncomeExpenseBucketData[] = [];
  const byIso = new Map<string, IncomeExpenseBucketData>();

  for (let i = 0; i < 7; i++) {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    const iso = toISODate(d);
    const dow = d.getDay();
    const diaNum = String(d.getDate()).padStart(2, "0");
    const mesCurto = formatMesCurto(d.getMonth() + 1);

    const bucket: IncomeExpenseBucketData = {
      label: DIAS_SEMANA_CURTO[dow] ?? diaNum,
      detailLabel: `${DIAS_SEMANA_COMPLETO[dow] ?? ""} · ${diaNum} ${mesCurto}`,
      receitas: 0,
      gastos: 0,
      quantidade: 0,
    };
    buckets.push(bucket);
    byIso.set(iso, bucket);
  }

  for (const t of transacoes) {
    const bucket = byIso.get(t.dataTransacao.slice(0, 10));
    if (!bucket) continue;
    const val = valorAbsoluto(t);
    if (t.tipo === "RECEITA") {
      bucket.receitas = round2(bucket.receitas + val);
    } else {
      bucket.gastos = round2(bucket.gastos + val);
    }
    bucket.quantidade += 1;
  }

  return buckets;
}

function construirBucketsMes(
  transacoes: Transacao[],
  inicioIso: string,
  fimIso: string,
): IncomeExpenseBucketData[] {
  const ref = parseISODate(inicioIso);
  const fimDate = parseISODate(fimIso);
  const ultimoDiaMes = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  const diaLimite = Math.max(fimDate.getDate(), Math.min(ultimoDiaMes, 28));
  const mesCurto = formatMesCurto(ref.getMonth() + 1);

  const faixas: Array<{ label: string; inicioDia: number; fimDia: number; titulo: string }> = [
    { label: "01–07", inicioDia: 1, fimDia: 7, titulo: `Semana 1 · 01 a 07 ${mesCurto}` },
    { label: "08–14", inicioDia: 8, fimDia: 14, titulo: `Semana 2 · 08 a 14 ${mesCurto}` },
    { label: "15–21", inicioDia: 15, fimDia: 21, titulo: `Semana 3 · 15 a 21 ${mesCurto}` },
    {
      label: `22–${ultimoDiaMes}`,
      inicioDia: 22,
      fimDia: Math.max(ultimoDiaMes, diaLimite),
      titulo: `Semana 4 · 22 a ${ultimoDiaMes} ${mesCurto}`,
    },
  ];

  const buckets: IncomeExpenseBucketData[] = faixas.map((f) => ({
    label: f.label,
    detailLabel: f.titulo,
    receitas: 0,
    gastos: 0,
    quantidade: 0,
  }));

  for (const t of transacoes) {
    const dia = parseISODate(t.dataTransacao).getDate();
    const idx = dia <= 7 ? 0 : dia <= 14 ? 1 : dia <= 21 ? 2 : 3;
    const bucket = buckets[idx]!;
    const val = valorAbsoluto(t);
    if (t.tipo === "RECEITA") {
      bucket.receitas = round2(bucket.receitas + val);
    } else {
      bucket.gastos = round2(bucket.gastos + val);
    }
    bucket.quantidade += 1;
  }

  return buckets;
}

function construirBucketsAno(
  transacoes: Transacao[],
  fimIso: string,
): IncomeExpenseBucketData[] {
  const fim = parseISODate(fimIso);
  const allMonths: Array<{ key: string; bucket: IncomeExpenseBucketData }> = [];
  const byKey = new Map<string, IncomeExpenseBucketData>();

  for (let offset = 11; offset >= 0; offset--) {
    const d = new Date(fim.getFullYear(), fim.getMonth() - offset, 1);
    const ano = d.getFullYear();
    const mes = d.getMonth() + 1;
    const key = `${ano}-${String(mes).padStart(2, "0")}`;
    const bucket: IncomeExpenseBucketData = {
      label: formatMesCurto(mes),
      detailLabel: formatMesAno(mes, ano),
      receitas: 0,
      gastos: 0,
      quantidade: 0,
    };
    allMonths.push({ key, bucket });
    byKey.set(key, bucket);
  }

  for (const t of transacoes) {
    const key = t.dataTransacao.slice(0, 7);
    const bucket = byKey.get(key);
    if (!bucket) continue;
    const val = valorAbsoluto(t);
    if (t.tipo === "RECEITA") {
      bucket.receitas = round2(bucket.receitas + val);
    } else {
      bucket.gastos = round2(bucket.gastos + val);
    }
    bucket.quantidade += 1;
  }

  // Exibe os últimos 6 meses se os 6 primeiros estiverem vazios, mantendo o eixo legível no mobile.
  const firstActiveIdx = allMonths.findIndex((m) => m.bucket.quantidade > 0);
  if (firstActiveIdx >= 6) {
    return allMonths.slice(6).map((m) => m.bucket);
  }
  return allMonths.map((m) => m.bucket);
}

/**
 * Consolida gastos confirmados por categoria, preservando quantidade de lançamentos
 * e ticket médio. Agrupa excedentes além das 6 principais em "Outras categorias"
 * para que a soma sempre corresponda a 100% dos gastos do período.
 */
export function construirDistribuicaoCategorias(
  transacoes: Transacao[],
  catMap: Map<number, Categoria>,
  maxSlices = 6,
): CategoryExpenseSliceData[] {
  const acc = new Map<number, { value: number; quantidade: number }>();

  for (const t of transacoes) {
    if (!contaNosTotais(t) || t.tipo !== "GASTO") continue;
    const key = t.categoriaId ?? 0;
    const prev = acc.get(key) ?? { value: 0, quantidade: 0 };
    acc.set(key, {
      value: round2(prev.value + valorAbsoluto(t)),
      quantidade: prev.quantidade + 1,
    });
  }

  const ordenadas: CategoryExpenseSliceData[] = Array.from(acc.entries())
    .map(([catId, info]) => {
      const cat = catMap.get(catId);
      return {
        id: catId,
        label: cat?.nome ?? "Sem categoria",
        value: info.value,
        color: cat?.corHex ?? "#94A3B8",
        quantidade: info.quantidade,
        ticketMedio: info.quantidade > 0 ? round2(info.value / info.quantidade) : 0,
      };
    })
    .sort((a, b) => b.value - a.value);

  if (ordenadas.length <= maxSlices) {
    return ordenadas;
  }

  const principais = ordenadas.slice(0, maxSlices - 1);
  const restantes = ordenadas.slice(maxSlices - 1);
  const outrosValor = round2(restantes.reduce((s, r) => s + r.value, 0));
  const outrosQtd = restantes.reduce((s, r) => s + r.quantidade, 0);

  return [
    ...principais,
    {
      id: -1,
      label: `Outras (${restantes.length})`,
      value: outrosValor,
      color: "#94A3B8",
      quantidade: outrosQtd,
      ticketMedio: outrosQtd > 0 ? round2(outrosValor / outrosQtd) : 0,
    },
  ];
}
