import type { Banco, ContaFinanceira, ContaFinanceiraDTO } from "../entities";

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
