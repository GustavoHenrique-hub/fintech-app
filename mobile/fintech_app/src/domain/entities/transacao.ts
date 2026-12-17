import type { DataHoraISO, DataISO, IndicadorSN } from "./common";

export type TipoTransacao = "RECEITA" | "GASTO";
export type OrigemTransacao = "manual" | "pdf" | "api" | "importado" | "sistema";
export type StatusRevisaoTransacao =
  | "EXTRAIDA"
  | "CLASSIFICADA"
  | "PENDENTE_REVISAO"
  | "CONFIRMADA"
  | "IGNORADA"
  | "ARQUIVADA";

export type VinculoTransacao =
  | "NENHUM"
  | "META_DEPOSITO"
  | "META_RETIRADA"
  | "CAIXINHA_DEBITO_AUTO";

export type DestinoRevisaoLancamento = "GASTO" | "RECEITA" | "ECONOMIA";

export interface Transacao {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  indEstorno?: IndicadorSN | null;
  tipo: TipoTransacao;
  descricao?: string | null;
  valor: number;
  dataTransacao: DataISO;
  categoriaId?: number | null;
  categoriaCode?: string | null;
  estabelecimento?: string | null;
  origem: OrigemTransacao;
  statusRevisao: StatusRevisaoTransacao;
  confiancaIa?: number | null;
  recorrente?: boolean;
  criadoEm?: DataHoraISO | null;
  estornadoAt?: DataHoraISO | null;
  observacao?: string | null;
  extratoId?: number | null;
  atualizadoEm?: DataHoraISO | null;
  saldoAplicado?: boolean;
  transacaoEstornadaId?: number | null;
  vinculo?: VinculoTransacao | null;
  vinculoId?: number | null;
  vinculoCode?: string | null;
}

export interface CriarTransacaoInput {
  contaId: number;
  contaCode: string;
  descricao?: string;
  valor: number;
  dataTransacao: DataISO;
  categoriaId: number;
  categoriaCode: string;
  estabelecimento?: string;
  origem: OrigemTransacao;
  observacao?: string;
}

export interface RevisarTransacaoInput {
  destino?: DestinoRevisaoLancamento;
  categoriaId?: number | null;
  categoriaCode?: string | null;
}

export interface RevisarLoteItemInput extends RevisarTransacaoInput {
  id: number;
  code: string;
}

export interface RevisarLoteResponse {
  revisadas: Transacao[];
  falhas: Array<{ id: number; code: string; erro: string }>;
}

export interface ResumoPeriodo {
  usuarioId: number;
  contaId: number;
  inicio: DataISO;
  fim: DataISO;
  totalReceitas: number;
  totalGastos: number;
  saldoPeriodo: number;
}

export type FiltroOrigemTransacao = "TODAS" | "METAS" | "CAIXINHAS_AUTO" | "DEMAIS";
export type AbaTransacao = "TODAS" | "RECEITA" | "GASTO" | "PENDENTE_REVISAO";

export interface FiltroTransacoes {
  busca?: string;
  aba?: AbaTransacao;
  origemFiltro?: FiltroOrigemTransacao;
  categoriaIds?: number[];
  somenteRecorrentes?: boolean;
  contaId?: number | null;
}
