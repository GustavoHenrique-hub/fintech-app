import type { DataHoraISO, DataISO, IndicadorSN } from "./common";

export type StatusExtrato =
  | "upload_recebido"
  | "validando"
  | "na_fila"
  | "extraindo"
  | "classificando"
  | "aguardando_ia"
  | "pendente_revisao"
  | "parcialmente_revisado"
  | "concluido"
  | "erro_formato"
  | "erro_extracao"
  | "erro_classificacao"
  | "erro_timeout"
  | "cancelado"
  | "reprocessando";

export const EXTRATO_PROCESSING_STATUSES: ReadonlySet<StatusExtrato> = new Set([
  "upload_recebido",
  "validando",
  "na_fila",
  "extraindo",
  "classificando",
  "aguardando_ia",
  "reprocessando",
]);

export const EXTRATO_ERROR_STATUSES: ReadonlySet<StatusExtrato> = new Set([
  "erro_formato",
  "erro_extracao",
  "erro_classificacao",
  "erro_timeout",
  "cancelado",
]);

export interface Extrato {
  id: number;
  code: string;
  usuarioId: number;
  contaId: number;
  transacaoId?: number | null;
  arquivoNome?: string | null;
  bancoDetectado?: string | null;
  periodoInicio?: DataISO | null;
  periodoFim?: DataISO | null;
  status: StatusExtrato;
  totalLancamentos: number;
  lancamentosConfirmados: number;
  lancamentosPendentes: number;
  indDelete?: IndicadorSN | null;
  criadoEm: DataHoraISO;
  deletedAt?: DataHoraISO | null;
}

export interface UploadExtratoFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
  webFile?: File;
}

export interface UploadExtratoInput {
  usuarioId: number;
  contaId: number;
  arquivo: UploadExtratoFile;
  assincrono?: boolean;
}
