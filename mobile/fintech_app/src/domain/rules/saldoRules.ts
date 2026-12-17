import type { Banco, ContaFinanceira, ContaFinanceiraDTO, Transacao } from "../entities";
import { contaNosTotais, valorAbsoluto } from "./transacaoRules";

export interface BalanceEvolutionPoint {
  label: string;
  value: number;
}

export interface BalanceEvolutionResult {
  suficiente: boolean;
  pontos: BalanceEvolutionPoint[];
  diasDistintos: number;
}

export const MIN_DIAS_EVOLUCAO_SALDO = 2;

function getLocalHojeISO(referencia: Date = new Date()): string {
  const y = referencia.getFullYear();
  const m = String(referencia.getMonth() + 1).padStart(2, "0");
  const d = String(referencia.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDateLabel(isoDate: string, hojeIso: string): string {
  if (isoDate === hojeIso) return "Hoje";
  const parts = isoDate.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return isoDate;
}

/**
 * Reconstrói a evolução real do saldo a partir das transações confirmadas da conta.
 * Não gera dados fictícios ou prévias: exige movimentações confirmadas em pelo menos
 * `MIN_DIAS_EVOLUCAO_SALDO` dias distintos para montar o gráfico corretamente.
 */
export function construirSerieEvolucaoSaldo(
  transacoes: Transacao[],
  saldoAtual: number | null | undefined,
  options?: { maxPontos?: number; hojeIso?: string },
): BalanceEvolutionResult {
  if (saldoAtual == null || !Number.isFinite(saldoAtual)) {
    return { suficiente: false, pontos: [], diasDistintos: 0 };
  }

  const maxPontos = options?.maxPontos ?? 7;
  const hojeIso = options?.hojeIso ?? getLocalHojeISO();

  const netPorDia = new Map<string, number>();
  for (const t of transacoes) {
    if (!contaNosTotais(t)) continue;
    const dataIso = t.dataTransacao?.slice(0, 10);
    if (!dataIso || !/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) continue;
    const delta = t.tipo === "RECEITA" ? valorAbsoluto(t) : -valorAbsoluto(t);
    netPorDia.set(dataIso, round2((netPorDia.get(dataIso) ?? 0) + delta));
  }

  const datasOrdenadas = Array.from(netPorDia.keys()).sort();
  if (datasOrdenadas.length < MIN_DIAS_EVOLUCAO_SALDO) {
    return {
      suficiente: false,
      pontos: [],
      diasDistintos: datasOrdenadas.length,
    };
  }

  const saldos: number[] = new Array(datasOrdenadas.length).fill(0);
  saldos[datasOrdenadas.length - 1] = round2(saldoAtual);
  for (let i = datasOrdenadas.length - 2; i >= 0; i--) {
    const proxData = datasOrdenadas[i + 1]!;
    const netProx = netPorDia.get(proxData) ?? 0;
    saldos[i] = round2(saldos[i + 1]! - netProx);
  }

  const startIdx = Math.max(0, datasOrdenadas.length - maxPontos);
  const pontos: BalanceEvolutionPoint[] = datasOrdenadas.slice(startIdx).map((iso, idx) => ({
    label: formatShortDateLabel(iso, hojeIso),
    value: saldos[startIdx + idx]!,
  }));

  return {
    suficiente: pontos.length >= MIN_DIAS_EVOLUCAO_SALDO,
    pontos,
    diasDistintos: datasOrdenadas.length,
  };
}

const DEFAULT_BANK_COLORS: Record<string, string> = {
  nubank: "#8A05BE",
  itau: "#DF6300",
  bradesco: "#CC092F",
  santander: "#DC0000",
  caixa: "#005CA9",
  bb: "#F6C000",
  "banco do brasil": "#F6C000",
  inter: "#FF7A00",
  "c6 bank": "#23232B",
  c6: "#23232B",
  xp: "#1A1A2E",
  btg: "#0E2245",
  picpay: "#1A9E4B",
  "mercado pago": "#0084C2",
};

function inferBankColor(nome: string): string {
  const norm = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  for (const [k, hex] of Object.entries(DEFAULT_BANK_COLORS)) {
    if (norm.includes(k)) return hex;
  }
  return "#5B3CD7";
}

export function enriquecerContasComBancos(
  contas: ContaFinanceiraDTO[],
  bancos: Banco[],
): ContaFinanceira[] {
  const porId = new Map<number, Banco>();
  const porCode = new Map<string, Banco>();
  for (const b of bancos) {
    porId.set(b.id, b);
    porCode.set(b.code, b);
  }

  return contas
    .filter((c) => c.ativa && c.indDelete !== "S" && !c.deletedAt)
    .map((c) => {
      const banco = porId.get(c.bancoId) ?? porCode.get(c.bancoCode);
      const nomeBanco = banco?.nome ?? `Conta ${c.code}`;
      return {
        ...c,
        banco: nomeBanco,
        nome: nomeBanco,
        corHex: banco?.corHex || inferBankColor(nomeBanco),
        icone: banco?.icone ?? null,
      };
    });
}

export function calcularPatrimonioTotal(conta: Pick<ContaFinanceira, "saldoAtual" | "saldoEconomias">): number {
  return round2((conta.saldoAtual ?? 0) + (conta.saldoEconomias ?? 0));
}

export function calcularSaldoLivre(saldoAtual: number, reservadoRestanteCaixinhas: number): number {
  return round2(saldoAtual - Math.max(0, reservadoRestanteCaixinhas));
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
