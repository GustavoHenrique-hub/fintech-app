import {
  EXTRATO_ERROR_STATUSES,
  EXTRATO_PROCESSING_STATUSES,
  type Categoria,
  type DestinoRevisaoLancamento,
  type Extrato,
  type StatusExtrato,
  type StatusRevisaoTransacao,
  type Transacao,
} from "../entities";

export type ExtratoBadgeVariant = "purple" | "green" | "pink" | "yellow" | "neutral";

export type FiltroExtrato = "TODOS" | "PROCESSANDO" | "PENDENTES" | "CONCLUIDOS" | "ERROS";

export interface ExtratoStatusMeta {
  label: string;
  description: string;
  variant: ExtratoBadgeVariant;
  /** 1..4 durante o pipeline de processamento; 5 quando finalizado; 0 quando erro/cancelado. */
  stepIndex: number;
  /** Percentual visual 0..100 para a barra de progresso. */
  progress: number;
  isProcessing: boolean;
  isError: boolean;
}

export const ETAPAS_PROCESSAMENTO_EXTRATO = [
  { id: 1, label: "Envio" },
  { id: 2, label: "Na fila" },
  { id: 3, label: "Extração" },
  { id: 4, label: "IA" },
] as const;

const STATUS_META_MAP: Record<StatusExtrato, ExtratoStatusMeta> = {
  upload_recebido: {
    label: "Upload recebido",
    description: "Arquivo recebido. Preparando validação inicial.",
    variant: "neutral",
    stepIndex: 1,
    progress: 18,
    isProcessing: true,
    isError: false,
  },
  validando: {
    label: "Validando",
    description: "Verificando formato e integridade do arquivo.",
    variant: "purple",
    stepIndex: 1,
    progress: 28,
    isProcessing: true,
    isError: false,
  },
  na_fila: {
    label: "Na fila",
    description: "Aguardando a automação iniciar a leitura do extrato.",
    variant: "purple",
    stepIndex: 2,
    progress: 40,
    isProcessing: true,
    isError: false,
  },
  reprocessando: {
    label: "Reprocessando",
    description: "Reenviado para a fila de leitura automática.",
    variant: "purple",
    stepIndex: 2,
    progress: 42,
    isProcessing: true,
    isError: false,
  },
  extraindo: {
    label: "Extraindo",
    description: "Lendo o documento e identificando cada movimentação.",
    variant: "purple",
    stepIndex: 3,
    progress: 64,
    isProcessing: true,
    isError: false,
  },
  classificando: {
    label: "Classificando",
    description: "IA organizando categorias e níveis de confiança.",
    variant: "purple",
    stepIndex: 4,
    progress: 82,
    isProcessing: true,
    isError: false,
  },
  aguardando_ia: {
    label: "Aguardando IA",
    description: "Finalizando a classificação inteligente dos lançamentos.",
    variant: "purple",
    stepIndex: 4,
    progress: 88,
    isProcessing: true,
    isError: false,
  },
  pendente_revisao: {
    label: "Pendente de revisão",
    description: "Lançamentos extraídos e prontos para sua conferência.",
    variant: "yellow",
    stepIndex: 5,
    progress: 100,
    isProcessing: false,
    isError: false,
  },
  parcialmente_revisado: {
    label: "Parcialmente revisado",
    description: "Alguns lançamentos ainda aguardam sua confirmação.",
    variant: "yellow",
    stepIndex: 5,
    progress: 100,
    isProcessing: false,
    isError: false,
  },
  concluido: {
    label: "Concluído",
    description: "Todos os lançamentos confirmados no saldo e nos relatórios.",
    variant: "green",
    stepIndex: 5,
    progress: 100,
    isProcessing: false,
    isError: false,
  },
  erro_formato: {
    label: "Erro de formato",
    description: "Não foi possível interpretar o layout deste arquivo.",
    variant: "pink",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: true,
  },
  erro_extracao: {
    label: "Erro na extração",
    description: "Falha ao extrair os lançamentos do documento.",
    variant: "pink",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: true,
  },
  erro_classificacao: {
    label: "Erro na classificação",
    description: "Falha ao classificar os lançamentos com IA.",
    variant: "pink",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: true,
  },
  erro_timeout: {
    label: "Tempo esgotado",
    description: "A leitura demorou além do limite. Você pode reenviar.",
    variant: "pink",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: true,
  },
  cancelado: {
    label: "Cancelado",
    description: "Processamento cancelado. Você pode reenviar quando quiser.",
    variant: "pink",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: true,
  },
};

export function getExtratoStatusMeta(status: StatusExtrato | string): ExtratoStatusMeta {
  const found = STATUS_META_MAP[status as StatusExtrato];
  if (found) return found;
  return {
    label: String(status || "Desconhecido"),
    description: "Status do extrato.",
    variant: "neutral",
    stepIndex: 0,
    progress: 0,
    isProcessing: false,
    isError: false,
  };
}

export function getRevisaoStatusMeta(status: StatusRevisaoTransacao): {
  label: string;
  variant: ExtratoBadgeVariant;
} {
  switch (status) {
    case "EXTRAIDA":
      return { label: "Extraída", variant: "neutral" };
    case "CLASSIFICADA":
      return { label: "Classificada", variant: "purple" };
    case "PENDENTE_REVISAO":
      return { label: "Pendente de revisão", variant: "yellow" };
    case "CONFIRMADA":
      return { label: "Confirmada", variant: "green" };
    case "IGNORADA":
      return { label: "Ignorada", variant: "neutral" };
    case "ARQUIVADA":
      return { label: "Arquivada", variant: "neutral" };
  }
}

export function isExtratoProcessando(status: StatusExtrato): boolean {
  return EXTRATO_PROCESSING_STATUSES.has(status);
}

export function isExtratoErro(status: StatusExtrato): boolean {
  return EXTRATO_ERROR_STATUSES.has(status);
}

export function podeCancelarExtrato(extrato: Pick<Extrato, "status">): boolean {
  return isExtratoProcessando(extrato.status);
}

export function podeReenviarExtrato(
  extrato: Pick<Extrato, "status" | "totalLancamentos">,
): boolean {
  return isExtratoErro(extrato.status) && (extrato.totalLancamentos ?? 0) === 0;
}

export function isTransacaoPendenteRevisao(t: Pick<Transacao, "statusRevisao">): boolean {
  return (
    t.statusRevisao === "PENDENTE_REVISAO" ||
    t.statusRevisao === "EXTRAIDA" ||
    t.statusRevisao === "CLASSIFICADA"
  );
}

export function isTransacaoConfirmadaAtiva(
  t: Pick<Transacao, "statusRevisao" | "estornadoAt" | "indEstorno">,
): boolean {
  return t.statusRevisao === "CONFIRMADA" && !t.estornadoAt && t.indEstorno !== "S";
}

export function destinoSugeridoTransacao(
  t: Pick<Transacao, "tipo"> | null | undefined,
): DestinoRevisaoLancamento {
  return t?.tipo === "RECEITA" ? "RECEITA" : "GASTO";
}

export function categoriasCompativeisComDestino(
  categorias: Categoria[],
  destino: DestinoRevisaoLancamento,
): Categoria[] {
  if (destino === "ECONOMIA") return [];
  const alvo = destino.toUpperCase();
  return categorias.filter((c) => {
    if (c.sistema) return false;
    const tipo = (c.tipo ?? "").toUpperCase();
    return tipo === alvo || tipo === "AMBOS";
  });
}

export interface ResumoExtratos {
  total: number;
  emProcessamento: number;
  aguardandoRevisao: number;
  concluidos: number;
  comErro: number;
  totalLancamentosPendentes: number;
}

export function calcularResumoExtratos(extratos: Extrato[]): ResumoExtratos {
  let emProcessamento = 0;
  let aguardandoRevisao = 0;
  let concluidos = 0;
  let comErro = 0;
  let totalLancamentosPendentes = 0;

  for (const ext of extratos) {
    if (isExtratoProcessando(ext.status)) {
      emProcessamento += 1;
    } else if (isExtratoErro(ext.status)) {
      comErro += 1;
    } else if (ext.lancamentosPendentes > 0 || ext.status === "pendente_revisao" || ext.status === "parcialmente_revisado") {
      aguardandoRevisao += 1;
    } else if (ext.status === "concluido") {
      concluidos += 1;
    }
    totalLancamentosPendentes += Math.max(0, ext.lancamentosPendentes ?? 0);
  }

  return {
    total: extratos.length,
    emProcessamento,
    aguardandoRevisao,
    concluidos,
    comErro,
    totalLancamentosPendentes,
  };
}

export function filtrarExtratos(extratos: Extrato[], filtro: FiltroExtrato): Extrato[] {
  if (filtro === "TODOS") return extratos;
  if (filtro === "PROCESSANDO") return extratos.filter((e) => isExtratoProcessando(e.status));
  if (filtro === "PENDENTES") {
    return extratos.filter(
      (e) =>
        e.lancamentosPendentes > 0 ||
        e.status === "pendente_revisao" ||
        e.status === "parcialmente_revisado",
    );
  }
  if (filtro === "CONCLUIDOS") return extratos.filter((e) => e.status === "concluido");
  return extratos.filter((e) => isExtratoErro(e.status));
}

export function ordenarExtratosRecentes(extratos: Extrato[]): Extrato[] {
  return [...extratos].sort((a, b) => {
    const ta = new Date(a.criadoEm).getTime();
    const tb = new Date(b.criadoEm).getTime();
    if (Number.isFinite(ta) && Number.isFinite(tb) && tb !== ta) {
      return tb - ta;
    }
    return b.id - a.id;
  });
}
