import { API_LIMITS } from "../../../core/constants/apiLimits";
import type {
  AnaliseFinanceiraIA,
  Banco,
  Caixinha,
  Categoria,
  CodigoVinculoTelegram,
  ConsentimentoLgpd,
  ContaFinanceira,
  ContaFinanceiraDTO,
  DetalheMeta,
  Extrato,
  LoginResponse,
  Meta,
  MovimentacaoEconomia,
  MovimentoMeta,
  Notificacao,
  ResumoCaixinhas,
  ResumoPeriodo,
  RevisarLoteResponse,
  Transacao,
  Usuario,
} from "../../../domain/entities";
import type { RepositorySet } from "../../../domain/repositories/RepositorySet";
import { enriquecerContasComBancos } from "../../../domain/rules";
import { httpClient } from "../../http/httpClient";

type RawMetaDTO = Meta & {
  competencias?: Meta["competenciasRecentes"];
};

type RawResumoCaixinhaItemDTO = ResumoCaixinhas["caixinhas"][number] & {
  reservaRestante?: number;
};

type RawResumoCaixinhasDTO = Omit<ResumoCaixinhas, "caixinhas"> & {
  caixinhas?: RawResumoCaixinhaItemDTO[];
};

function normalizeMeta(raw: RawMetaDTO): Meta {
  return {
    ...raw,
    competenciasRecentes: raw.competenciasRecentes ?? raw.competencias ?? [],
  };
}

function normalizeResumoCaixinhas(raw: RawResumoCaixinhasDTO): ResumoCaixinhas {
  return {
    ...raw,
    caixinhas: (raw.caixinhas ?? []).map((item) => ({
      ...item,
      valorRestante: item.valorRestante ?? item.reservaRestante ?? 0,
    })),
  };
}

export function createApiRepositories(): RepositorySet {
  return {
    auth: {
      async login(credentials) {
        const { data } = await httpClient.post<LoginResponse>("/auth/login", credentials);
        return data;
      },
      async logout() {
        await httpClient.delete("/auth/logout");
      },
    },

    usuario: {
      async cadastrar(input) {
        const { data } = await httpClient.post<Usuario>("/usuarios", input);
        return data;
      },
      async buscarMe() {
        const { data } = await httpClient.get<Usuario>("/usuarios/me");
        return data;
      },
      async buscarPorId(id) {
        const { data } = await httpClient.get<Usuario>(`/usuarios/${id}`);
        return data;
      },
      async atualizar(id, input) {
        const { data } = await httpClient.patch<Usuario>(`/usuarios/${id}`, input);
        return data;
      },
      async alterarSenha(id, input) {
        await httpClient.patch(`/usuarios/${id}/senha`, input, { skipAuthLogout: true });
      },
      async excluirConta(senhaAtual) {
        await httpClient.delete("/usuarios/me", {
          data: { senhaAtual },
          skipAuthLogout: true,
        });
      },
      async gerarCodigoTelegram() {
        const { data } = await httpClient.post<CodigoVinculoTelegram>(
          "/usuarios/me/telegram/codigo-vinculo",
        );
        return data;
      },
      async desvincularTelegram() {
        await httpClient.delete("/usuarios/me/telegram");
      },
    },

    conta: {
      async listarBancos() {
        const { data } = await httpClient.get<Banco[]>("/bancos");
        return data;
      },
      async listarPorUsuario(usuarioId) {
        const [contasRes, bancosRes] = await Promise.all([
          httpClient.get<ContaFinanceiraDTO[]>(`/contas/usuario/${usuarioId}`),
          httpClient.get<Banco[]>("/bancos"),
        ]);
        return enriquecerContasComBancos(contasRes.data, bancosRes.data);
      },
      async criar(input) {
        const [contaRes, bancosRes] = await Promise.all([
          httpClient.post<ContaFinanceiraDTO>("/contas", input),
          httpClient.get<Banco[]>("/bancos"),
        ]);
        const enriched = enriquecerContasComBancos([contaRes.data], bancosRes.data);
        return (
          enriched[0] ?? {
            ...contaRes.data,
            banco: "Conta",
            nome: "Conta",
            corHex: "#5B3CD7",
          }
        );
      },
      async remover(id, code) {
        await httpClient.patch(`/contas/${id}/${code}/remover`);
      },
      async listarEconomias(id, code) {
        const { data } = await httpClient.get<MovimentacaoEconomia[]>(
          `/contas/${id}/${code}/economias`,
        );
        return data;
      },
      async aportarEconomia(id, code, input) {
        const { data } = await httpClient.post<MovimentacaoEconomia>(
          `/contas/${id}/${code}/economias/aporte`,
          input,
        );
        return data;
      },
      async resgatarEconomia(id, code, input) {
        const { data } = await httpClient.post<MovimentacaoEconomia>(
          `/contas/${id}/${code}/economias/resgate`,
          input,
        );
        return data;
      },
    },

    categoria: {
      async listarPadrao() {
        const { data } = await httpClient.get<Categoria[]>("/categorias/padrao");
        return data;
      },
      async criar(input) {
        const { data } = await httpClient.post<Categoria>("/categorias", input);
        return data;
      },
    },

    transacao: {
      async listarPorUsuario(usuarioId) {
        const { data } = await httpClient.get<Transacao[]>(`/transacoes/usuario/${usuarioId}`);
        return data;
      },
      async listarPorConta(contaId) {
        const { data } = await httpClient.get<Transacao[]>(`/transacoes/conta/${contaId}`);
        return data;
      },
      async listarPorExtrato(extratoId) {
        const { data } = await httpClient.get<Transacao[]>(`/transacoes/extrato/${extratoId}`);
        return data;
      },
      async criar(input, idempotencyKey) {
        const { data } = await httpClient.post<Transacao>("/transacoes", input, {
          headers: { "Idempotency-Key": idempotencyKey },
        });
        return data;
      },
      async estornar(id, code, contaId, contaCode) {
        const { data } = await httpClient.patch<Transacao>(`/transacoes/${id}/${code}/estornar`, {
          contaId,
          contaCode,
        });
        return data;
      },
      async revisar(id, code, input) {
        const { data } = await httpClient.patch<Transacao>(
          `/transacoes/${id}/${code}/revisar`,
          input ?? null,
        );
        return data;
      },
      async revisarLote(itens) {
        const { data } = await httpClient.post<RevisarLoteResponse>("/transacoes/revisar-lote", {
          itens,
        });
        return data;
      },
      async desfazerRevisao(id, code) {
        const { data } = await httpClient.patch<Transacao>(
          `/transacoes/${id}/${code}/desfazer-revisao`,
        );
        return data;
      },
      async buscarResumoPeriodo(params) {
        const { data } = await httpClient.get<ResumoPeriodo>("/transacoes/resumo-periodo", {
          params,
        });
        return data;
      },
    },

    extrato: {
      async listarPorUsuario(usuarioId) {
        const { data } = await httpClient.get<Extrato[]>(`/extratos/usuario/${usuarioId}`);
        return data;
      },
      async upload(input) {
        const formData = new FormData();
        formData.append("usuarioId", String(input.usuarioId));
        formData.append("contaId", String(input.contaId));
        formData.append("assincrono", String(Boolean(input.assincrono)));
        if (input.arquivo.webFile) {
          formData.append("arquivo", input.arquivo.webFile, input.arquivo.name);
        } else {
          formData.append("arquivo", {
            uri: input.arquivo.uri,
            name: input.arquivo.name,
            type: input.arquivo.type || "application/octet-stream",
          } as unknown as Blob);
        }

        const { data } = await httpClient.post<Extrato>("/extratos/upload", formData, {
          headers: { "Content-Type": input.arquivo.webFile ? undefined : "multipart/form-data" },
          transformRequest: (d) => d,
          timeout: API_LIMITS.UPLOAD_TIMEOUT_MS,
        });
        return data;
      },
      async reenviar(id, code) {
        const { data } = await httpClient.post<Extrato>(`/extratos/${id}/${code}/reenviar`);
        return data;
      },
      async cancelar(id, code) {
        const { data } = await httpClient.patch<Extrato>(`/extratos/${id}/${code}/cancelar`);
        return data;
      },
      async remover(id, code) {
        const { data } = await httpClient.patch<Extrato>(`/extratos/${id}/${code}/remover`);
        return data;
      },
    },

    caixinha: {
      async listar(incluirInativas = false) {
        const { data } = await httpClient.get<Caixinha[]>("/caixinhas", {
          params: { incluirInativas },
        });
        return data;
      },
      async buscarResumo(params) {
        const { data } = await httpClient.get<RawResumoCaixinhasDTO>("/caixinhas/resumo", {
          params,
        });
        return normalizeResumoCaixinhas(data);
      },
      async criar(input) {
        const { data } = await httpClient.post<Caixinha>("/caixinhas", input);
        return data;
      },
      async atualizar(id, code, input) {
        const { data } = await httpClient.put<Caixinha>(`/caixinhas/${id}/${code}`, input);
        return data;
      },
      async remover(id, code) {
        await httpClient.delete(`/caixinhas/${id}/${code}`);
      },
    },

    meta: {
      async listar(incluirEncerradas = false) {
        const { data } = await httpClient.get<RawMetaDTO[]>("/metas", {
          params: { incluirEncerradas },
        });
        return data.map(normalizeMeta);
      },
      async buscarDetalhe(id, code) {
        const { data } = await httpClient.get<{ meta: RawMetaDTO; movimentos: MovimentoMeta[] }>(
          `/metas/${id}/${code}`,
        );
        return {
          meta: normalizeMeta(data.meta),
          movimentos: data.movimentos ?? [],
        };
      },
      async criar(input) {
        const { data } = await httpClient.post<RawMetaDTO>("/metas", input);
        return normalizeMeta(data);
      },
      async atualizar(id, code, input) {
        const { data } = await httpClient.put<RawMetaDTO>(`/metas/${id}/${code}`, input);
        return normalizeMeta(data);
      },
      async depositarMes(id, code, idempotencyKey) {
        const { data } = await httpClient.post<MovimentoMeta>(
          `/metas/${id}/${code}/deposito-mes`,
          {},
          { headers: { "Idempotency-Key": idempotencyKey } },
        );
        return data;
      },
      async aportar(id, code, input, idempotencyKey) {
        const { data } = await httpClient.post<MovimentoMeta>(
          `/metas/${id}/${code}/aportes`,
          input,
          { headers: { "Idempotency-Key": idempotencyKey } },
        );
        return data;
      },
      async resgatar(id, code, input, idempotencyKey) {
        const { data } = await httpClient.post<MovimentoMeta>(
          `/metas/${id}/${code}/resgates`,
          input,
          { headers: { "Idempotency-Key": idempotencyKey } },
        );
        return data;
      },
      async revogarMovimento(id, code, movimentoId, movimentoCode, input, idempotencyKey) {
        const { data } = await httpClient.post<MovimentoMeta>(
          `/metas/${id}/${code}/movimentos/${movimentoId}/${movimentoCode}/revogar`,
          input,
          { headers: { "Idempotency-Key": idempotencyKey } },
        );
        return data;
      },
      async pausar(id, code) {
        const { data } = await httpClient.post<RawMetaDTO>(`/metas/${id}/${code}/pausar`);
        return normalizeMeta(data);
      },
      async retomar(id, code) {
        const { data } = await httpClient.post<RawMetaDTO>(`/metas/${id}/${code}/retomar`);
        return normalizeMeta(data);
      },
      async encerrar(id, code, contaDestinoId, contaDestinoCode) {
        const { data } = await httpClient.post<RawMetaDTO>(`/metas/${id}/${code}/encerrar`, {
          contaDestinoId,
          contaDestinoCode,
        });
        return normalizeMeta(data);
      },
    },

    analiseIa: {
      async gerar(input) {
        const { data } = await httpClient.post<AnaliseFinanceiraIA>("/analises-ia/gerar", input, {
          timeout: API_LIMITS.AI_ANALYSIS_TIMEOUT_MS,
        });
        return data;
      },
    },

    notificacao: {
      async listarPorUsuario(usuarioId) {
        const { data } = await httpClient.get<Notificacao[]>(`/notificacoes/usuario/${usuarioId}`);
        return data;
      },
    },

    consentimento: {
      async listarPorUsuario(usuarioId) {
        const { data } = await httpClient.get<ConsentimentoLgpd[]>(
          `/consentimentos/usuario/${usuarioId}`,
        );
        return data;
      },
      async registrar(input) {
        const { data } = await httpClient.post<ConsentimentoLgpd>("/consentimentos", input);
        return data;
      },
    },
  };
}
