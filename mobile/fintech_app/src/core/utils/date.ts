const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

const MESES_CURTOS_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const clean = iso.slice(0, 10);
  const [yStr, mStr, dStr] = clean.split("-");
  const y = Number(yStr) || new Date().getFullYear();
  const m = (Number(mStr) || 1) - 1;
  const d = Number(dStr) || 1;
  return new Date(y, m, d);
}

export function getHojeISO(): string {
  return toISODate(new Date());
}

export function getOntemISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
}

export function getCompetenciaAtual(): { mes: number; ano: number; chave: string } {
  const now = new Date();
  const mes = now.getMonth() + 1;
  const ano = now.getFullYear();
  return { mes, ano, chave: `${ano}-${String(mes).padStart(2, "0")}` };
}

export function formatMesAno(mes: number, ano: number): string {
  const nome = MESES_PT[(mes - 1 + 12) % 12] ?? "Mês";
  return `${nome} ${ano}`;
}

export function formatMesCurto(mes: number): string {
  return MESES_CURTOS_PT[(mes - 1 + 12) % 12] ?? "";
}

export function formatDataCurta(iso: string): string {
  const date = parseISODate(iso);
  const day = String(date.getDate()).padStart(2, "0");
  const mon = MESES_CURTOS_PT[date.getMonth()] ?? "";
  return `${day} ${mon}`;
}

export function formatDataRelativa(iso: string, referencia?: Date): string {
  const ref = referencia ?? new Date();
  const hoje = toISODate(ref);
  const ontemDate = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
  const ontem = toISODate(ontemDate);
  const key = iso.slice(0, 10);

  if (key === hoje) return `Hoje · ${formatDataCurta(key)}`;
  if (key === ontem) return `Ontem · ${formatDataCurta(key)}`;

  const date = parseISODate(key);
  const day = String(date.getDate()).padStart(2, "0");
  const mon = MESES_CURTOS_PT[date.getMonth()] ?? "";
  const sameYear = date.getFullYear() === ref.getFullYear();
  return sameYear ? `${day} ${mon}` : `${day} ${mon} ${date.getFullYear()}`;
}

export function formatSaudacaoData(date = new Date()): string {
  const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const diaSemana = dias[date.getDay()] ?? "";
  const mes = MESES_PT[date.getMonth()]?.toLowerCase() ?? "";
  return `${diaSemana}, ${date.getDate()} de ${mes}`;
}

export type PeriodoFiltro = "semana" | "mes" | "ano";

export function getIntervaloPeriodo(
  periodo: PeriodoFiltro,
  referencia = new Date(),
): { inicio: string; fim: string } {
  const fim = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
  const inicio = new Date(fim);
  if (periodo === "semana") {
    inicio.setDate(fim.getDate() - 6);
  } else if (periodo === "mes") {
    inicio.setDate(1);
  } else {
    inicio.setMonth(fim.getMonth() - 11, 1);
  }
  return { inicio: toISODate(inicio), fim: toISODate(fim) };
}

export function formatUltimaAtualizacao(updatedAt?: number | null, now = new Date()): string {
  if (!updatedAt || !Number.isFinite(updatedAt) || updatedAt <= 0) {
    return "Toque para atualizar";
  }

  const d = new Date(updatedAt);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const hora = `${hh}h${mm}`;

  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return `Atualizado hoje às ${hora}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) {
    return `Atualizado ontem às ${hora}`;
  }

  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `Atualizado em ${dd}/${mo} às ${hora}`;
}
