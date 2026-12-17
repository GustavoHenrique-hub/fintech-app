export type StatusCaixinha =
  | "DENTRO_DO_LIMITE"
  | "PROXIMO_DO_LIMITE"
  | "LIMITE_ALCANCADO"
  | "ESTOURADA";

export interface Caixinha {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  valorPlanejado: number;
  recorrente: boolean;
  mesReferencia: number;
  anoReferencia: number;
  ativa: boolean;
  debitoAutomatico?: boolean;
  diaDebito?: number | null;
}

export interface CriarCaixinhaInput {
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  valorPlanejado: number;
  recorrente?: boolean;
  mesReferencia: number;
  anoReferencia: number;
  ativa?: boolean;
  debitoAutomatico?: boolean;
  diaDebito?: number | null;
}

export interface ResumoCaixinhaItem {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  categoriaNome: string;
  categoriaIcone?: string | null;
  categoriaCorHex?: string | null;
  categoriaNatureza?: "FIXO" | "VARIAVEL" | null;
  valorPlanejado: number;
  valorGasto: number;
  valorRestante: number;
  valorExcedente: number;
  percentualConsumido: number;
  status: StatusCaixinha;
  recorrente: boolean;
  debitoAutomatico?: boolean;
  diaDebito?: number | null;
}

export interface ResumoCaixinhas {
  mes: number;
  ano: number;
  mesEncerrado: boolean;
  caixinhas: ResumoCaixinhaItem[];
  totalPlanejado: number;
  totalGastoEmCaixinhas: number;
  totalReservadoRestante: number;
  totalExcedente: number;
  totalPendenteRevisao: number;
  saldoAtual: number;
  saldoLivre: number;
}
