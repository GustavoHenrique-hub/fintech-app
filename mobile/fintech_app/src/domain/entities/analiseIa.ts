import type { DataHoraISO, DataISO } from "./common";

export type SeveridadeAlertaIA = "ALTA" | "MEDIA" | "BAIXA";

export interface AlertaIA {
  titulo: string;
  descricao: string;
  severidade: SeveridadeAlertaIA;
}

export interface RecomendacaoIA {
  titulo: string;
  acao: string;
  impactoEstimado?: string | null;
}

export interface AnaliseFinanceiraIA {
  scoreSaude: number;
  classificacaoSaude: string;
  resumoExecutivo: string;
  analiseReceitas: string;
  analiseGastos: string;
  analiseEconomias: string;
  alertas: AlertaIA[];
  recomendacoes: RecomendacaoIA[];
  metaEconomiaSugerida?: number | string | null;
  modeloUtilizado?: string | null;
  geradaEm: DataHoraISO;
  emCache?: boolean;
}

export interface GerarAnaliseIaInput {
  contaId?: number | null;
  inicio: DataISO;
  fim: DataISO;
  forcarAtualizacao?: boolean;
}
