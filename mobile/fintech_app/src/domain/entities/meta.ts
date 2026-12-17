import type { DataHoraISO, DataISO } from "./common";

export type StatusMeta = "ATIVA" | "PAUSADA" | "CONCLUIDA" | "ENCERRADA";

export type EstadoCompetenciaMeta =
  | "PENDENTE"
  | "DEPOSITADO"
  | "DEPOSITADO_AUTO"
  | "ATRASADO"
  | "REVOGADO"
  | "PULADO"
  | "PAUSADO";

export type TipoMovimentoMeta = "DEPOSITO_MENSAL" | "APORTE" | "REVOGACAO" | "RESGATE";

export interface CompetenciaMeta {
  competencia: string; // yyyy-MM
  estado: EstadoCompetenciaMeta;
  valor?: number | null;
  movimentoId?: number | null;
  movimentoCode?: string | null;
}

export interface Meta {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  nome: string;
  icone?: string | null;
  corHex?: string | null;
  valorAlvo: number;
  valorMensal: number;
  valorGuardado: number;
  diaDeposito: number;
  dataLimite?: DataISO | null;
  status: StatusMeta;
  estadoMesAtual: EstadoCompetenciaMeta;
  competenciasRecentes: CompetenciaMeta[];
  previsaoConclusao?: string | null; // yyyy-MM
  criadoEm?: DataHoraISO | null;
}

export interface MovimentoMeta {
  id: number;
  code: string;
  metaId: number;
  metaCode: string;
  contaId: number;
  contaCode: string;
  tipo: TipoMovimentoMeta;
  valor: number;
  competencia?: string | null;
  justificativa?: string | null;
  automatico?: boolean;
  revogado?: boolean;
  criadoEm: DataHoraISO;
}

export interface DetalheMeta {
  meta: Meta;
  movimentos: MovimentoMeta[];
}

export interface CriarMetaInput {
  contaId: number;
  contaCode: string;
  nome: string;
  icone?: string;
  corHex?: string;
  valorAlvo: number;
  valorMensal: number;
  diaDeposito: number;
  dataLimite?: DataISO | null;
}

export interface AporteMetaInput {
  valor: number;
  justificativa?: string;
}

export interface ResgateMetaInput {
  valor: number;
  justificativa: string;
  contaDestinoId?: number;
  contaDestinoCode?: string;
}

export interface RevogarMetaInput {
  justificativa: string;
  contaDestinoId?: number;
  contaDestinoCode?: string;
}
