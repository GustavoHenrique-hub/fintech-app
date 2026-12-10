import { api, apiUnwrap } from "../api";
import type { DataISO } from "@/types/api";

export type ClassificacaoSaudeIA = "EXCELENTE" | "BOA" | "ATENCAO" | "CRITICA" | "SEM_DADOS";
export type SeveridadeAlertaIA = "ALTA" | "MEDIA" | "BAIXA";

export interface AlertaIA {
  titulo: string;
  descricao: string;
  severidade: SeveridadeAlertaIA;
}

export interface RecomendacaoIA {
  titulo: string;
  acao: string;
  impactoEstimado: string;
}

export interface AnaliseFinanceiraIA {
  scoreSaude: number;
  classificacaoSaude: ClassificacaoSaudeIA;
  resumoExecutivo: string;
  analiseReceitas: string;
  analiseGastos: string;
  analiseEconomias: string;
  alertas: AlertaIA[];
  recomendacoes: RecomendacaoIA[];
  metaEconomiaSugerida: number;
  modeloUtilizado: string;
  geradaEm: string;
  emCache: boolean;
}

export interface GerarAnaliseIaParams {
  contaId: number | null;
  inicio: DataISO;
  fim: DataISO;
  forcarAtualizacao?: boolean;
}

export const analiseIaService = {
  /** Solicita ao backend (Google Gemini) o diagnóstico financeiro do usuário no período. */
  gerar: (params: GerarAnaliseIaParams): Promise<AnaliseFinanceiraIA> =>
    apiUnwrap(
      api.post<AnaliseFinanceiraIA>(
        "/analises-ia/gerar",
        {
          contaId: params.contaId,
          inicio: params.inicio,
          fim: params.fim,
          forcarAtualizacao: params.forcarAtualizacao ?? false,
        },
        { timeout: 45_000 },
      ),
    ),
};
