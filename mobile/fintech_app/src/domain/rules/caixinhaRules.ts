import type { StatusCaixinha } from "../entities";

export function calcularPercentualConsumido(valorGasto: number, valorPlanejado: number): number {
  if (valorPlanejado <= 0) return 0;
  return Math.max(0, Math.round((valorGasto / valorPlanejado) * 100));
}

export function classificarStatusCaixinha(
  valorGasto: number,
  valorPlanejado: number,
): StatusCaixinha {
  if (valorPlanejado <= 0) return "DENTRO_DO_LIMITE";
  if (valorGasto > valorPlanejado) return "ESTOURADA";
  if (valorGasto === valorPlanejado) return "LIMITE_ALCANCADO";
  const pct = (valorGasto / valorPlanejado) * 100;
  if (pct >= 80) return "PROXIMO_DO_LIMITE";
  return "DENTRO_DO_LIMITE";
}
