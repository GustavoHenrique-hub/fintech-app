const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const brlCompactFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatBRL(value: number, options?: { hidden?: boolean; compact?: boolean }): string {
  if (options?.hidden) return "R$ •••••";
  const safe = Number.isFinite(value) ? value : 0;
  return (options?.compact ? brlCompactFormatter : brlFormatter).format(safe);
}

export function formatBRLSigned(
  value: number,
  tipo: "RECEITA" | "GASTO",
  options?: { hidden?: boolean },
): string {
  if (options?.hidden) return "R$ •••••";
  const abs = Math.abs(Number.isFinite(value) ? value : 0);
  const formatted = brlFormatter.format(abs);
  return tipo === "RECEITA" ? `+ ${formatted}` : `- ${formatted}`;
}

export function parseCurrencyDigits(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  const cents = Number.parseInt(digits, 10);
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
}

export function formatCurrencyInput(value: number): string {
  const safe = Number.isFinite(value) && value >= 0 ? value : 0;
  return safe.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const local = parts[0] ?? "";
  const domain = parts[1] ?? "";
  if (local.length <= 2) return `${local[0] ?? "*"}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}
