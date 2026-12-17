import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { generateIdempotencyKey } from "../../core/utils/idempotency";
import { subscribeExtratoStream } from "../../data/http/extratoStream";
import { getRepositories } from "../../data/repositories/repositoryFactory";
import {
  getMemoryTransacoesCache,
  loadTransacoesCache,
  saveTransacoesCache,
} from "../../data/storage/financeCacheStorage";
import {
  EXTRATO_PROCESSING_STATUSES,
  type AporteMetaInput,
  type AtualizarUsuarioInput,
  type ConsentimentoLgpd,
  type CriarCaixinhaInput,
  type CriarContaInput,
  type CriarMetaInput,
  type CriarTransacaoInput,
  type Extrato,
  type GerarAnaliseIaInput,
  type MovimentarEconomiaInput,
  type RegistrarConsentimentoInput,
  type ResgateMetaInput,
  type RevisarLoteItemInput,
  type RevisarTransacaoInput,
  type RevogarMetaInput,
  type TipoConsentimentoLgpd,
  type UploadExtratoInput,
} from "../../domain/entities";
import { useAuth } from "../providers/AuthProvider";
import { useTutorialStore } from "../stores/tutorialStore";

export const QUERY_KEYS = {
  usuario: ["usuario"] as const,
  bancos: ["bancos"] as const,
  contas: ["contas"] as const,
  categorias: ["categorias"] as const,
  transacoes: ["transacoes"] as const,
  transacoesExtrato: (extratoId: number) => ["transacoes-extrato", extratoId] as const,
  resumoPeriodo: ["resumo-periodo"] as const,
  extratos: ["extratos"] as const,
  caixinhasResumo: (mes: number, ano: number, contaId?: number) =>
    ["resumo-caixinhas", mes, ano, contaId ?? "all"] as const,
  metas: ["metas"] as const,
  metaDetalhe: (id: number) => ["meta-detalhe", id] as const,
  analiseIa: ["analise-ia"] as const,
  notificacoes: ["notificacoes"] as const,
  consentimentos: ["consentimentos"] as const,
};

export function useRepositories() {
  return getRepositories();
}

export function useInvalidarFinanceiro() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.contas });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transacoes });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.resumoPeriodo });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.extratos });
    queryClient.invalidateQueries({ queryKey: ["resumo-caixinhas"] });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.metas });
    queryClient.invalidateQueries({ queryKey: ["transacoes-extrato"] });
    queryClient.invalidateQueries({ queryKey: ["meta-detalhe"] });
  };
}

export function useUsuario() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: [...QUERY_KEYS.usuario, session?.idUsuario],
    queryFn: () => repos.usuario.buscarPorId(session!.idUsuario),
    enabled: Boolean(session),
  });
}

export function useBancos() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: QUERY_KEYS.bancos,
    queryFn: () => repos.conta.listarBancos(),
    enabled: Boolean(session),
    staleTime: 10 * 60_000,
  });
}

export function useContas() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: [...QUERY_KEYS.contas, session?.idUsuario],
    queryFn: () => repos.conta.listarPorUsuario(session!.idUsuario),
    enabled: Boolean(session),
  });
}

export function useCategorias() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: QUERY_KEYS.categorias,
    queryFn: () => repos.categoria.listarPadrao(),
    enabled: Boolean(session),
    staleTime: 10 * 60_000,
  });
}

export function useTransacoes() {
  const repos = useRepositories();
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const usuarioId = session?.idUsuario;

  // Hidrata do cache local (AsyncStorage) na abertura da sessão para resposta instantânea.
  useEffect(() => {
    if (!usuarioId) return;
    const key = [...QUERY_KEYS.transacoes, usuarioId];
    if (queryClient.getQueryData(key)) return;
    let active = true;
    void loadTransacoesCache(usuarioId).then((cached) => {
      if (!active || !cached) return;
      if (!queryClient.getQueryData(key)) {
        queryClient.setQueryData(key, cached.data, { updatedAt: cached.updatedAt });
      }
    });
    return () => {
      active = false;
    };
  }, [usuarioId, queryClient]);

  const memCached = usuarioId ? getMemoryTransacoesCache(usuarioId) : null;

  return useQuery({
    queryKey: [...QUERY_KEYS.transacoes, usuarioId],
    queryFn: async () => {
      const list = await repos.transacao.listarPorUsuario(usuarioId!);
      await saveTransacoesCache(usuarioId!, list);
      return list;
    },
    enabled: Boolean(usuarioId),
    initialData: memCached?.data,
    initialDataUpdatedAt: memCached?.updatedAt,
    staleTime: 15 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

function upsertExtratoCache(list: Extrato[] | undefined, updated: Extrato): Extrato[] {
  const current = list ?? [];
  const idx = current.findIndex((item) => item.id === updated.id);
  if (idx === -1) {
    return [updated, ...current];
  }
  const next = [...current];
  next[idx] = updated;
  return next;
}

export function useTransacoesExtrato(extratoId: number | null) {
  const repos = useRepositories();
  return useQuery({
    queryKey: QUERY_KEYS.transacoesExtrato(extratoId ?? 0),
    queryFn: () => repos.transacao.listarPorExtrato(extratoId!),
    enabled: Boolean(extratoId),
  });
}

export function useExtratos() {
  const repos = useRepositories();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const usuarioId = session?.idUsuario;

  useEffect(() => {
    if (!usuarioId) return;

    return subscribeExtratoStream(usuarioId, {
      onEvent: (event) => {
        const extratosKey = [...QUERY_KEYS.extratos, usuarioId];

        if (event.tipo === "extrato_removido") {
          queryClient.setQueryData<Extrato[]>(extratosKey, (current) =>
            (current ?? []).filter((e) => e.id !== event.extrato.id),
          );
          return;
        }

        queryClient.setQueryData<Extrato[]>(extratosKey, (current) =>
          upsertExtratoCache(current, event.extrato),
        );

        // Quando o processamento encerra (pendente_revisao, concluido ou erro_*),
        // recarrega lançamentos, saldo e caixinhas instantaneamente — zero polling.
        if (!EXTRATO_PROCESSING_STATUSES.has(event.extrato.status)) {
          queryClient.invalidateQueries({
            queryKey: QUERY_KEYS.transacoesExtrato(event.extrato.id),
          });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transacoes });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.contas });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.resumoPeriodo });
          queryClient.invalidateQueries({ queryKey: ["resumo-caixinhas"] });
        }
      },
      onReconnect: () => {
        queryClient.invalidateQueries({ queryKey: [...QUERY_KEYS.extratos, usuarioId] });
      },
    });
  }, [usuarioId, queryClient]);

  return useQuery({
    queryKey: [...QUERY_KEYS.extratos, usuarioId],
    queryFn: () => repos.extrato.listarPorUsuario(usuarioId!),
    enabled: Boolean(usuarioId),
  });
}

export function useResumoCaixinhas(mes: number, ano: number, contaId?: number, contaCode?: string) {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: QUERY_KEYS.caixinhasResumo(mes, ano, contaId),
    queryFn: () => repos.caixinha.buscarResumo({ mes, ano, contaId, contaCode }),
    enabled: Boolean(session),
  });
}

export function useMetas(incluirEncerradas = false) {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: [...QUERY_KEYS.metas, incluirEncerradas],
    queryFn: () => repos.meta.listar(incluirEncerradas),
    enabled: Boolean(session),
  });
}

export function useNotificacoes() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: [...QUERY_KEYS.notificacoes, session?.idUsuario],
    queryFn: () => repos.notificacao.listarPorUsuario(session!.idUsuario),
    enabled: Boolean(session),
  });
}

export function useConsentimentos() {
  const repos = useRepositories();
  const { session } = useAuth();
  return useQuery({
    queryKey: [...QUERY_KEYS.consentimentos, session?.idUsuario],
    queryFn: () => repos.consentimento.listarPorUsuario(session!.idUsuario),
    enabled: Boolean(session),
  });
}

export function consentimentoAtivo(
  consentimentos: ConsentimentoLgpd[] | null | undefined,
  tipo: TipoConsentimentoLgpd,
): boolean {
  const doTipo = (consentimentos ?? []).filter((c) => c.tipo === tipo);
  if (doTipo.length === 0) return false;
  const maisRecente = doTipo.reduce((a, b) => {
    const ta = new Date(a.criadoEm).getTime();
    const tb = new Date(b.criadoEm).getTime();
    if (ta !== tb) return tb > ta ? b : a;
    return (b.id ?? 0) > (a.id ?? 0) ? b : a;
  });
  return Boolean(maisRecente.consentido) && !maisRecente.revogadoEm;
}

export function useCriarContaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  const completeFirstStep = useTutorialStore((s) => s.completeFirstStep);
  return useMutation({
    mutationFn: (input: CriarContaInput) => repos.conta.criar(input),
    onSuccess: () => {
      invalidar();
      completeFirstStep("bank");
    },
  });
}

export function useCriarTransacaoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  const completeFirstStep = useTutorialStore((s) => s.completeFirstStep);
  return useMutation({
    mutationFn: ({ input, idempotencyKey }: { input: CriarTransacaoInput; idempotencyKey?: string }) =>
      repos.transacao.criar(input, idempotencyKey ?? generateIdempotencyKey()),
    onSuccess: () => {
      invalidar();
      completeFirstStep("transaction");
    },
  });
}

export function useMovimentarEconomiaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      contaId,
      contaCode,
      tipo,
      input,
    }: {
      contaId: number;
      contaCode: string;
      tipo: "APORTE" | "RESGATE";
      input: MovimentarEconomiaInput;
    }) =>
      tipo === "APORTE"
        ? repos.conta.aportarEconomia(contaId, contaCode, input)
        : repos.conta.resgatarEconomia(contaId, contaCode, input),
    onSuccess: invalidar,
  });
}

export function useEstornarTransacaoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      contaId,
      contaCode,
    }: {
      id: number;
      code: string;
      contaId: number;
      contaCode: string;
    }) => repos.transacao.estornar(id, code, contaId, contaCode),
    onSuccess: invalidar,
  });
}

export function useRevisarTransacaoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      input,
    }: {
      id: number;
      code: string;
      input?: RevisarTransacaoInput;
    }) => repos.transacao.revisar(id, code, input),
    onSuccess: invalidar,
  });
}

export function useRevisarLoteMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: (itens: RevisarLoteItemInput[]) => repos.transacao.revisarLote(itens),
    onSuccess: invalidar,
  });
}

export function useDesfazerRevisaoTransacaoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({ id, code }: { id: number; code: string }) =>
      repos.transacao.desfazerRevisao(id, code),
    onSuccess: invalidar,
  });
}

export function useUploadExtratoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  const completeFirstStep = useTutorialStore((s) => s.completeFirstStep);
  return useMutation({
    mutationFn: (input: UploadExtratoInput) => repos.extrato.upload(input),
    onSuccess: () => {
      invalidar();
      completeFirstStep("transaction");
    },
  });
}

export function useReenviarExtratoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({ id, code }: { id: number; code: string }) => repos.extrato.reenviar(id, code),
    onSuccess: invalidar,
  });
}

export function useCancelarExtratoMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({ id, code }: { id: number; code: string }) => repos.extrato.cancelar(id, code),
    onSuccess: invalidar,
  });
}

export function useCriarCaixinhaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  const completeFirstStep = useTutorialStore((s) => s.completeFirstStep);
  return useMutation({
    mutationFn: (input: CriarCaixinhaInput) => repos.caixinha.criar(input),
    onSuccess: () => {
      invalidar();
      completeFirstStep("budget_or_goal");
    },
  });
}

export function useRemoverCaixinhaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({ id, code }: { id: number; code: string }) => repos.caixinha.remover(id, code),
    onSuccess: invalidar,
  });
}

export function useCriarMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  const completeFirstStep = useTutorialStore((s) => s.completeFirstStep);
  return useMutation({
    mutationFn: (input: CriarMetaInput) => repos.meta.criar(input),
    onSuccess: () => {
      invalidar();
      completeFirstStep("budget_or_goal");
    },
  });
}

export function useDepositarMesMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      idempotencyKey,
    }: {
      id: number;
      code: string;
      idempotencyKey?: string;
    }) => repos.meta.depositarMes(id, code, idempotencyKey ?? generateIdempotencyKey()),
    onSuccess: invalidar,
  });
}

export function useAportarMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      input,
    }: {
      id: number;
      code: string;
      input: AporteMetaInput;
    }) => repos.meta.aportar(id, code, input, generateIdempotencyKey()),
    onSuccess: invalidar,
  });
}

export function useResgatarMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      input,
    }: {
      id: number;
      code: string;
      input: ResgateMetaInput;
    }) => repos.meta.resgatar(id, code, input, generateIdempotencyKey()),
    onSuccess: invalidar,
  });
}

export function useRevogarMovimentoMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      movimentoId,
      movimentoCode,
      input,
    }: {
      id: number;
      code: string;
      movimentoId: number;
      movimentoCode: string;
      input: RevogarMetaInput;
    }) =>
      repos.meta.revogarMovimento(
        id,
        code,
        movimentoId,
        movimentoCode,
        input,
        generateIdempotencyKey(),
      ),
    onSuccess: invalidar,
  });
}

export function useAlterarStatusMetaMutation() {
  const repos = useRepositories();
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({
      id,
      code,
      acao,
    }: {
      id: number;
      code: string;
      acao: "pausar" | "retomar" | "encerrar";
    }) => {
      if (acao === "pausar") return repos.meta.pausar(id, code);
      if (acao === "retomar") return repos.meta.retomar(id, code);
      return repos.meta.encerrar(id, code);
    },
    onSuccess: invalidar,
  });
}

export function useGerarAnaliseIaMutation() {
  const repos = useRepositories();
  return useMutation({
    mutationFn: (input: GerarAnaliseIaInput) => repos.analiseIa.gerar(input),
  });
}

export function useRegistrarConsentimentoMutation() {
  const repos = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegistrarConsentimentoInput) => repos.consentimento.registrar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.consentimentos });
    },
  });
}

export function useGerarCodigoTelegramMutation() {
  const repos = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (usuarioId: number) => {
      await repos.consentimento.registrar({
        usuarioId,
        tipo: "bot_telegram",
        versaoPolitica: "1.0",
        consentido: true,
      });
      return repos.usuario.gerarCodigoTelegram();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.consentimentos });
    },
  });
}

export function useDesvincularTelegramMutation() {
  const repos = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repos.usuario.desvincularTelegram(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.usuario });
    },
  });
}

export function useAtualizarUsuarioMutation() {
  const repos = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: AtualizarUsuarioInput }) =>
      repos.usuario.atualizar(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.usuario });
    },
  });
}
