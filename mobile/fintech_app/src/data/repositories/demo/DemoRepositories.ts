import type { RepositorySet } from "../../../domain/repositories/RepositorySet";
import { DemoStore, demoStore } from "./DemoStore";

export function createDemoRepositories(store: DemoStore = demoStore): RepositorySet {
  return {
    auth: {
      async login(credentials) {
        const user = await store.getUsuario();
        if (credentials.email && credentials.email !== user.email) {
          await store.atualizarUsuario({ email: credentials.email });
        }
        return {
          token: "demo-session-token",
          idUsuario: user.id,
          usuarioCode: user.usercode,
          expiraEm: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        };
      },
      async logout() {
        // No-op in demo mode
      },
    },

    usuario: {
      async cadastrar(input) {
        await store.reset({
          nome: input.nome,
          email: input.email,
          telefone: input.telefone ?? null,
          dataNascimento: input.dataNascimento,
        });
        return store.getUsuario();
      },
      buscarMe: () => store.getUsuario(),
      buscarPorId: () => store.getUsuario(),
      atualizar: (_id, input) => store.atualizarUsuario(input),
      async alterarSenha() {
        // Accepted in demo mode
      },
      async excluirConta() {
        await store.reset();
      },
      gerarCodigoTelegram: () => store.gerarCodigoTelegram(),
      desvincularTelegram: () => store.desvincularTelegram(),
    },

    conta: {
      listarBancos: () => store.listarBancos(),
      listarPorUsuario: () => store.listarContas(),
      criar: (input) => store.criarConta(input),
      remover: (id) => store.removerConta(id),
      async listarEconomias() {
        return [];
      },
      aportarEconomia: (id, _code, input) => store.movimentarEconomia(id, "APORTE", input),
      resgatarEconomia: (id, _code, input) => store.movimentarEconomia(id, "RESGATE", input),
    },

    categoria: {
      listarPadrao: () => store.listarCategorias(),
      criar: (input) => store.criarCategoria(input),
    },

    transacao: {
      listarPorUsuario: () => store.listarTransacoes(),
      listarPorConta: (contaId) => store.listarTransacoes({ contaId }),
      listarPorExtrato: (extratoId) => store.listarTransacoes({ extratoId }),
      criar: (input, idempotencyKey) => store.criarTransacao(input, idempotencyKey),
      estornar: (id) => store.estornarTransacao(id),
      revisar: (id, _code, input) => store.revisarTransacao(id, input),
      revisarLote: (itens) => store.revisarLote(itens),
      desfazerRevisao: (id) => store.desfazerRevisao(id),
      buscarResumoPeriodo: (params) =>
        store.buscarResumoPeriodo({
          usuarioId: params.usuarioId,
          contaId: params.contaId,
          inicio: params.inicio,
          fim: params.fim,
        }),
    },

    extrato: {
      listarPorUsuario: () => store.listarExtratos(),
      upload: (input) => store.uploadExtrato(input),
      async reenviar(id) {
        const list = await store.listarExtratos();
        return list.find((e) => e.id === id) ?? list[0]!;
      },
      async cancelar(id) {
        const list = await store.listarExtratos();
        return list.find((e) => e.id === id) ?? list[0]!;
      },
      remover: (id) => store.removerExtrato(id),
    },

    caixinha: {
      listar: (incluirInativas) => store.listarCaixinhas(incluirInativas),
      buscarResumo: (params) =>
        store.buscarResumoCaixinhas({
          mes: params.mes,
          ano: params.ano,
          contaId: params.contaId,
        }),
      criar: (input) => store.criarCaixinha(input),
      atualizar: (id, _code, input) => store.atualizarCaixinha(id, input),
      remover: (id) => store.removerCaixinha(id),
    },

    meta: {
      listar: (incluirEncerradas) => store.listarMetas(incluirEncerradas),
      buscarDetalhe: (id) => store.buscarDetalheMeta(id),
      criar: (input) => store.criarMeta(input),
      atualizar: (id, _code, input) => store.atualizarMeta(id, input),
      depositarMes: (id, _code, key) => store.depositarMesMeta(id, key),
      aportar: (id, _code, input, key) => store.aportarMeta(id, input, key),
      resgatar: (id, _code, input, key) => store.resgatarMeta(id, input, key),
      revogarMovimento: (id, _code, mId, _mCode, input, key) =>
        store.revogarMovimentoMeta(id, mId, input, key),
      pausar: (id) => store.alterarStatusMeta(id, "PAUSADA"),
      retomar: (id) => store.alterarStatusMeta(id, "ATIVA"),
      encerrar: (id) => store.alterarStatusMeta(id, "ENCERRADA"),
    },

    analiseIa: {
      gerar: (input) => store.gerarAnaliseIa(input),
    },

    notificacao: {
      listarPorUsuario: () => store.listarNotificacoes(),
    },
  };
}
