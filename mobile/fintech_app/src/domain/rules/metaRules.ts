import type { Meta } from "../entities";

export function calcularProgressoMeta(meta: Pick<Meta, "valorGuardado" | "valorAlvo">): number {
  if (meta.valorAlvo <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((meta.valorGuardado / meta.valorAlvo) * 100)));
}

export function calcularValorRestanteMeta(meta: Pick<Meta, "valorGuardado" | "valorAlvo">): number {
  return Math.max(0, Math.round((meta.valorAlvo - meta.valorGuardado) * 100) / 100);
}

export function calcularMesesNecessarios(
  meta: Pick<Meta, "valorGuardado" | "valorAlvo" | "valorMensal">,
): number {
  const restante = calcularValorRestanteMeta(meta);
  if (restante <= 0) return 0;
  if (meta.valorMensal <= 0) return Number.POSITIVE_INFINITY;
  return Math.ceil(restante / meta.valorMensal);
}

export function calcularPrevisaoConclusao(
  meta: Pick<Meta, "valorGuardado" | "valorAlvo" | "valorMensal">,
  referencia = new Date(),
): { ano: number; mes: number; chave: string } | null {
  const meses = calcularMesesNecessarios(meta);
  if (!Number.isFinite(meses)) return null;
  const target = new Date(referencia.getFullYear(), referencia.getMonth() + meses, 1);
  const ano = target.getFullYear();
  const mes = target.getMonth() + 1;
  return {
    ano,
    mes,
    chave: `${ano}-${String(mes).padStart(2, "0")}`,
  };
}

export function calcularValorProximoDeposito(
  meta: Pick<Meta, "valorGuardado" | "valorAlvo" | "valorMensal">,
): number {
  const restante = calcularValorRestanteMeta(meta);
  if (restante <= 0) return 0;
  return Math.min(meta.valorMensal, restante);
}

export function podeMarcarCheckMes(meta: Pick<Meta, "status" | "estadoMesAtual">): boolean {
  if (meta.status !== "ATIVA") return false;
  return (
    meta.estadoMesAtual === "PENDENTE" ||
    meta.estadoMesAtual === "ATRASADO" ||
    meta.estadoMesAtual === "REVOGADO"
  );
}
