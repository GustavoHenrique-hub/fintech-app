// Apresentação das caixinhas de orçamento. O cálculo (gasto, reserva, Saldo Livre)
// é do backend — aqui só rótulos, cores, largura da barra e validação do formulário.
import type { StatusCaixinha } from "@/types/api";

interface ConfigStatus {
  rotulo: string;
  /** Classe de texto do selo. */
  texto: string;
  /** Classe de fundo do selo. */
  fundo: string;
  /** Classe da barra de progresso. */
  barra: string;
}

export const STATUS_CAIXINHA: Record<StatusCaixinha, ConfigStatus> = {
  DENTRO_DO_LIMITE:  { rotulo: "Dentro do limite",  texto: "text-success",     fundo: "bg-surface-green",  barra: "bg-success" },
  PROXIMO_DO_LIMITE: { rotulo: "Perto do limite",   texto: "text-warning-foreground", fundo: "bg-surface-yellow", barra: "bg-warning" },
  LIMITE_ALCANCADO:  { rotulo: "Limite alcançado",  texto: "text-primary",     fundo: "bg-surface-purple", barra: "bg-primary" },
  ESTOURADA:         { rotulo: "Estourou",          texto: "text-destructive", fundo: "bg-surface-pink",   barra: "bg-destructive" },
};

/** Largura da barra (0–100). Estourada fica cheia — o excedente aparece em texto. */
export function larguraBarra(percentualConsumido: number | null | undefined): number {
  const p = Number(percentualConsumido ?? 0);
  if (!Number.isFinite(p) || p <= 0) return 0;
  return Math.min(100, p);
}

/** "33%" / "108%": percentual inteiro para o selo. */
export function formatPercentual(percentualConsumido: number | null | undefined): string {
  const p = Number(percentualConsumido ?? 0);
  return `${Number.isFinite(p) ? Math.round(p) : 0}%`;
}

export interface MesAno {
  mes: number;
  ano: number;
}

export function mesAtual(hoje: Date = new Date()): MesAno {
  return { mes: hoje.getMonth() + 1, ano: hoje.getFullYear() };
}

/** "dezembro de 2026". */
export function descreverMes({ mes, ano }: MesAno): string {
  return new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

export interface FormCaixinha {
  contaId: number | null;
  categoriaId: number | null;
  /** Nome de categoria nova (quando o usuário escolhe "criar categoria"). */
  novaCategoria: string;
  criarCategoria: boolean;
  valorPlanejado: number | undefined;
}

/** Mensagem do primeiro problema do formulário, ou `null` quando está tudo certo. */
export function validarFormCaixinha(f: FormCaixinha): string | null {
  if (f.contaId == null) return "Escolha a conta de onde sai o dinheiro";
  if (f.criarCategoria) {
    if (!f.novaCategoria.trim()) return "Dê um nome para a nova categoria";
  } else if (f.categoriaId == null) {
    return "Escolha uma categoria";
  }
  if (f.valorPlanejado == null || !(f.valorPlanejado > 0)) return "Informe um valor maior que zero";
  return null;
}
