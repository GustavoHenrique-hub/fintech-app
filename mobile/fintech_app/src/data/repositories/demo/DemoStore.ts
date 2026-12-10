import { PREF_STORAGE_KEYS } from "../../../core/constants/storageKeys";
import { AppError } from "../../../core/errors/AppError";
import { getCompetenciaAtual, getHojeISO } from "../../../core/utils/date";
import type {
  AnaliseFinanceiraIA,
  AporteMetaInput,
  AtualizarUsuarioInput,
  Banco,
  Caixinha,
  Categoria,
  CodigoVinculoTelegram,
  ContaFinanceira,
  CriarCaixinhaInput,
  CriarCategoriaInput,
  CriarContaInput,
  CriarMetaInput,
  CriarTransacaoInput,
  DetalheMeta,
  Extrato,
  GerarAnaliseIaInput,
  Meta,
  MovimentacaoEconomia,
  MovimentarEconomiaInput,
  MovimentoMeta,
  Notificacao,
  ResgateMetaInput,
  ResumoCaixinhaItem,
  ResumoCaixinhas,
  ResumoPeriodo,
  RevisarLoteItemInput,
  RevisarLoteResponse,
  RevisarTransacaoInput,
  RevogarMetaInput,
  Transacao,
  UploadExtratoInput,
  Usuario,
} from "../../../domain/entities";
import {
  calcularPercentualConsumido,
  calcularPrevisaoConclusao,
  calcularSaldoLivre,
  calcularValorProximoDeposito,
  classificarStatusCaixinha,
  contaNosTotais,
  podeEstornarTransacao,
  podeMarcarCheckMes,
  round2,
  valorAbsoluto,
} from "../../../domain/rules";
import { preferencesStorage } from "../../storage/preferencesStorage";
import { createDemoSeed, type DemoDatabase } from "./demoSeed";

function makeCode(prefix: string, id: number): string {
  return `${prefix}${String(id).padStart(4, "0")}`.slice(0, 6).toUpperCase();
}

export class DemoStore {
  private db: DemoDatabase;
  private hydrated = false;
  private readonly persistToStorage: boolean;

  constructor(options?: { persistToStorage?: boolean; initialSeed?: DemoDatabase }) {
    this.persistToStorage = options?.persistToStorage ?? true;
    this.db = options?.initialSeed ?? createDemoSeed();
  }

  async ensureHydrated(): Promise<void> {
    if (this.hydrated || !this.persistToStorage) {
      this.hydrated = true;
      return;
    }
    const saved = await preferencesStorage.getJson<DemoDatabase>(PREF_STORAGE_KEYS.DEMO_STATE);
    if (saved && saved.usuario && Array.isArray(saved.contas)) {
      this.db = saved;
    }
    this.hydrated = true;
  }

  private async persist(): Promise<void> {
    if (!this.persistToStorage) return;
    await preferencesStorage.setJson(PREF_STORAGE_KEYS.DEMO_STATE, this.db);
  }

  async reset(usuarioOverrides?: Partial<Usuario>): Promise<void> {
    this.db = createDemoSeed(usuarioOverrides);
    this.hydrated = true;
    await this.persist();
  }

  private nextId(): number {
    this.db.nextId += 1;
    return this.db.nextId;
  }

  async getUsuario(): Promise<Usuario> {
    await this.ensureHydrated();
    return { ...this.db.usuario };
  }

  async atualizarUsuario(input: AtualizarUsuarioInput): Promise<Usuario> {
    await this.ensureHydrated();
    this.db.usuario = {
      ...this.db.usuario,
      email: input.email ?? this.db.usuario.email,
      telefone: input.telefone ?? this.db.usuario.telefone,
    };
    await this.persist();
    return { ...this.db.usuario };
  }

  async gerarCodigoTelegram(): Promise<CodigoVinculoTelegram> {
    await this.ensureHydrated();
    const codigo = `FS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    return {
      codigo,
      link: `https://t.me/FinSightBot?start=${codigo}`,
      botUsername: "@FinSightBot",
      expiraEm: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    };
  }

  async desvincularTelegram(): Promise<void> {
    await this.ensureHydrated();
    this.db.usuario.telegramChatId = null;
    await this.persist();
  }

  async listarBancos(): Promise<Banco[]> {
    await this.ensureHydrated();
    return this.db.bancos.map((b) => ({ ...b }));
  }

  async listarContas(): Promise<ContaFinanceira[]> {
    await this.ensureHydrated();
    return this.db.contas
      .filter((c) => c.ativa && c.indDelete !== "S")
      .map((c) => ({ ...c }));
  }

  async criarConta(input: CriarContaInput): Promise<ContaFinanceira> {
    await this.ensureHydrated();
    const banco = this.db.bancos.find((b) => b.id === input.bancoId || b.code === input.bancoCode);
    const id = this.nextId();
    const nova: ContaFinanceira = {
      id,
      code: makeCode("CT", id),
      usuarioId: this.db.usuario.id,
      tipo: input.tipo,
      bancoId: banco?.id ?? input.bancoId,
      bancoCode: banco?.code ?? input.bancoCode,
      banco: banco?.nome ?? "Novo Banco",
      nome: banco?.nome ?? "Novo Banco",
      corHex: banco?.corHex ?? "#5B3CD7",
      icone: banco?.icone ?? null,
      saldoInicial: input.saldoInicial,
      saldoAtual: input.saldoInicial,
      saldoEconomias: 0,
      padrao: input.padrao,
      ativa: true,
      indDelete: "N",
      criadoEm: new Date().toISOString(),
    };
    this.db.contas.push(nova);
    await this.persist();
    return nova;
  }

  async removerConta(id: number): Promise<void> {
    await this.ensureHydrated();
    const conta = this.db.contas.find((c) => c.id === id);
    if (!conta) throw new AppError("Conta não encontrada.", { code: "NOT_FOUND", status: 404 });
    conta.ativa = false;
    conta.indDelete = "S";
    conta.deletedAt = new Date().toISOString();
    await this.persist();
  }

  async movimentarEconomia(
    contaId: number,
    tipo: "APORTE" | "RESGATE",
    input: MovimentarEconomiaInput,
  ): Promise<MovimentacaoEconomia> {
    await this.ensureHydrated();
    const conta = this.db.contas.find((c) => c.id === contaId && c.ativa);
    if (!conta) throw new AppError("Conta não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (tipo === "APORTE") {
      if (conta.saldoAtual < input.valor) {
        throw new AppError("Saldo disponível insuficiente para guardar este valor.", {
          code: "VALIDATION",
          status: 400,
        });
      }
      conta.saldoAtual = round2(conta.saldoAtual - input.valor);
      conta.saldoEconomias = round2(conta.saldoEconomias + input.valor);
    } else {
      if (conta.saldoEconomias < input.valor) {
        throw new AppError("Saldo guardado insuficiente para resgate.", {
          code: "VALIDATION",
          status: 400,
        });
      }
      conta.saldoEconomias = round2(conta.saldoEconomias - input.valor);
      conta.saldoAtual = round2(conta.saldoAtual + input.valor);
    }
    const id = this.nextId();
    const mov: MovimentacaoEconomia = {
      id,
      code: makeCode("EC", id),
      contaId: conta.id,
      contaCode: conta.code,
      tipo,
      valor: input.valor,
      descricao: input.descricao ?? null,
      dataMovimentacao: getHojeISO(),
      criadoEm: new Date().toISOString(),
    };
    await this.persist();
    return mov;
  }

  async listarCategorias(): Promise<Categoria[]> {
    await this.ensureHydrated();
    return [...this.db.categorias];
  }

  async criarCategoria(input: CriarCategoriaInput): Promise<Categoria> {
    await this.ensureHydrated();
    const id = this.nextId();
    const nova: Categoria = {
      id,
      code: makeCode("CA", id),
      nome: input.nome,
      tipo: input.tipo,
      icone: input.icone ?? "tag",
      corHex: input.corHex ?? "#5B3CD7",
      padrao: false,
      natureza: input.tipo === "GASTO" ? (input.natureza ?? "VARIAVEL") : null,
    };
    this.db.categorias.push(nova);
    await this.persist();
    return nova;
  }

  async listarTransacoes(filter?: { contaId?: number; extratoId?: number }): Promise<Transacao[]> {
    await this.ensureHydrated();
    return this.db.transacoes
      .filter((t) => {
        if (filter?.contaId && t.contaId !== filter.contaId) return false;
        if (filter?.extratoId && t.extratoId !== filter.extratoId) return false;
        return true;
      })
      .sort((a, b) => b.dataTransacao.localeCompare(a.dataTransacao) || b.id - a.id);
  }

  async criarTransacao(input: CriarTransacaoInput, idempotencyKey: string): Promise<Transacao> {
    await this.ensureHydrated();
    const existing = this.db.usedIdempotencyKeys[`trx:${idempotencyKey}`] as Transacao | undefined;
    if (existing) return existing;

    const conta = this.db.contas.find((c) => c.id === input.contaId && c.ativa);
    if (!conta) throw new AppError("Conta não encontrada.", { code: "NOT_FOUND", status: 404 });

    const categoria = this.db.categorias.find((c) => c.id === input.categoriaId);
    const tipo: "RECEITA" | "GASTO" =
      categoria?.tipo === "RECEITA"
        ? "RECEITA"
        : categoria?.tipo === "GASTO"
          ? "GASTO"
          : input.valor < 0
            ? "GASTO"
            : "RECEITA";

    const absValor = Math.abs(input.valor);
    conta.saldoAtual = round2(tipo === "RECEITA" ? conta.saldoAtual + absValor : conta.saldoAtual - absValor);

    const id = this.nextId();
    const nova: Transacao = {
      id,
      code: makeCode("TX", id),
      contaId: conta.id,
      contaCode: conta.code,
      tipo,
      descricao: input.descricao ?? categoria?.nome ?? "Lançamento",
      estabelecimento: input.estabelecimento ?? input.descricao ?? categoria?.nome ?? "Lançamento",
      valor: absValor,
      dataTransacao: input.dataTransacao,
      categoriaId: input.categoriaId,
      categoriaCode: input.categoriaCode,
      origem: input.origem,
      statusRevisao: "CONFIRMADA",
      saldoAplicado: true,
      vinculo: "NENHUM",
      criadoEm: new Date().toISOString(),
    };

    this.db.transacoes.unshift(nova);
    this.db.usedIdempotencyKeys[`trx:${idempotencyKey}`] = nova;
    await this.persist();
    return nova;
  }

  async estornarTransacao(id: number): Promise<Transacao> {
    await this.ensureHydrated();
    const original = this.db.transacoes.find((t) => t.id === id);
    if (!original) throw new AppError("Transação não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (!podeEstornarTransacao(original)) {
      throw new AppError(
        "Esta transação não pode ser estornada diretamente (movimentos de meta devem ser revogados na tela de Metas).",
        { code: "VALIDATION", status: 400 },
      );
    }

    const conta = this.db.contas.find((c) => c.id === original.contaId);
    const abs = valorAbsoluto(original);
    if (conta) {
      conta.saldoAtual = round2(
        original.tipo === "GASTO" ? conta.saldoAtual + abs : conta.saldoAtual - abs,
      );
    }

    original.estornadoAt = new Date().toISOString();
    const estornoId = this.nextId();
    const contrapartida: Transacao = {
      id: estornoId,
      code: makeCode("ES", estornoId),
      contaId: original.contaId,
      contaCode: original.contaCode,
      indEstorno: "S",
      transacaoEstornadaId: original.id,
      tipo: original.tipo === "GASTO" ? "RECEITA" : "GASTO",
      descricao: `Estorno · ${original.estabelecimento || original.descricao || "Lançamento"}`,
      estabelecimento: `Estorno · ${original.estabelecimento || original.descricao || "Lançamento"}`,
      valor: abs,
      dataTransacao: getHojeISO(),
      categoriaId: original.categoriaId,
      categoriaCode: original.categoriaCode,
      origem: "manual",
      statusRevisao: "CONFIRMADA",
      vinculo: "NENHUM",
      criadoEm: new Date().toISOString(),
    };
    this.db.transacoes.unshift(contrapartida);
    await this.persist();
    return contrapartida;
  }

  async revisarTransacao(id: number, input?: RevisarTransacaoInput): Promise<Transacao> {
    await this.ensureHydrated();
    const trx = this.db.transacoes.find((t) => t.id === id);
    if (!trx) throw new AppError("Transação não encontrada.", { code: "NOT_FOUND", status: 404 });

    const estavaPendente = trx.statusRevisao !== "CONFIRMADA";
    if (input?.categoriaId) {
      trx.categoriaId = input.categoriaId;
      trx.categoriaCode = input.categoriaCode ?? trx.categoriaCode;
    }
    if (input?.destino === "RECEITA") trx.tipo = "RECEITA";
    if (input?.destino === "GASTO") trx.tipo = "GASTO";

    trx.statusRevisao = "CONFIRMADA";

    if (estavaPendente && !trx.saldoAplicado) {
      const conta = this.db.contas.find((c) => c.id === trx.contaId);
      if (conta) {
        const abs = valorAbsoluto(trx);
        conta.saldoAtual = round2(
          trx.tipo === "RECEITA" ? conta.saldoAtual + abs : conta.saldoAtual - abs,
        );
      }
      trx.saldoAplicado = true;
    }

    if (trx.extratoId) {
      this.recalcularContadoresExtrato(trx.extratoId);
    }

    await this.persist();
    return { ...trx };
  }

  async revisarLote(itens: RevisarLoteItemInput[]): Promise<RevisarLoteResponse> {
    await this.ensureHydrated();
    const revisadas: Transacao[] = [];
    const falhas: Array<{ id: number; code: string; erro: string }> = [];

    for (const item of itens) {
      try {
        const updated = await this.revisarTransacao(item.id, item);
        revisadas.push(updated);
      } catch (err) {
        falhas.push({
          id: item.id,
          code: item.code,
          erro: err instanceof Error ? err.message : "Erro ao revisar item",
        });
      }
    }

    return { revisadas, falhas };
  }

  async desfazerRevisao(id: number): Promise<Transacao> {
    await this.ensureHydrated();
    const trx = this.db.transacoes.find((t) => t.id === id);
    if (!trx) throw new AppError("Transação não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (trx.saldoAplicado) {
      const conta = this.db.contas.find((c) => c.id === trx.contaId);
      if (conta) {
        const abs = valorAbsoluto(trx);
        conta.saldoAtual = round2(
          trx.tipo === "RECEITA" ? conta.saldoAtual - abs : conta.saldoAtual + abs,
        );
      }
      trx.saldoAplicado = false;
    }
    trx.statusRevisao = "PENDENTE_REVISAO";
    if (trx.extratoId) this.recalcularContadoresExtrato(trx.extratoId);
    await this.persist();
    return { ...trx };
  }

  private recalcularContadoresExtrato(extratoId: number): void {
    const ext = this.db.extratos.find((e) => e.id === extratoId);
    if (!ext) return;
    const trxs = this.db.transacoes.filter((t) => t.extratoId === extratoId);
    const confirmados = trxs.filter((t) => t.statusRevisao === "CONFIRMADA").length;
    const pendentes = trxs.filter((t) => t.statusRevisao !== "CONFIRMADA").length;
    ext.lancamentosConfirmados = confirmados;
    ext.lancamentosPendentes = pendentes;
    ext.totalLancamentos = trxs.length;
    if (pendentes === 0 && trxs.length > 0) {
      ext.status = "concluido";
    } else if (confirmados > 0 && pendentes > 0) {
      ext.status = "parcialmente_revisado";
    } else {
      ext.status = "pendente_revisao";
    }
  }

  async buscarResumoPeriodo(params: {
    usuarioId: number;
    contaId: number;
    inicio: string;
    fim: string;
  }): Promise<ResumoPeriodo> {
    await this.ensureHydrated();
    const trxs = this.db.transacoes.filter(
      (t) =>
        t.contaId === params.contaId &&
        contaNosTotais(t) &&
        t.dataTransacao >= params.inicio &&
        t.dataTransacao <= params.fim,
    );
    const totalReceitas = round2(
      trxs.filter((t) => t.tipo === "RECEITA").reduce((acc, t) => acc + valorAbsoluto(t), 0),
    );
    const totalGastos = round2(
      trxs.filter((t) => t.tipo === "GASTO").reduce((acc, t) => acc + valorAbsoluto(t), 0),
    );
    return {
      usuarioId: params.usuarioId,
      contaId: params.contaId,
      inicio: params.inicio,
      fim: params.fim,
      totalReceitas,
      totalGastos,
      saldoPeriodo: round2(totalReceitas - totalGastos),
    };
  }

  async listarExtratos(): Promise<Extrato[]> {
    await this.ensureHydrated();
    return this.db.extratos
      .filter((e) => e.indDelete !== "S")
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async uploadExtrato(input: UploadExtratoInput): Promise<Extrato> {
    await this.ensureHydrated();
    const conta = this.db.contas.find((c) => c.id === input.contaId) ?? this.db.contas[0]!;
    const extratoId = this.nextId();
    const hoje = getHojeISO();

    const novoExtrato: Extrato = {
      id: extratoId,
      code: makeCode("EX", extratoId),
      usuarioId: this.db.usuario.id,
      contaId: conta.id,
      arquivoNome: input.arquivo.name,
      bancoDetectado: conta.banco,
      periodoInicio: hoje,
      periodoFim: hoje,
      status: "pendente_revisao",
      totalLancamentos: 2,
      lancamentosConfirmados: 0,
      lancamentosPendentes: 2,
      indDelete: "N",
      criadoEm: new Date().toISOString(),
    };

    const sugestoes = [
      {
        estabelecimento: "Supermercado Carrefour",
        descricao: "Compra extraída pela IA",
        valor: 168.4,
        categoriaId: 3,
        categoriaCode: "CAT003",
        confiancaIa: 93,
      },
      {
        estabelecimento: "Posto Shell Select",
        descricao: "Abastecimento extraído pela IA",
        valor: 120.0,
        categoriaId: 7,
        categoriaCode: "CAT007",
        confiancaIa: 89,
      },
    ];

    for (const s of sugestoes) {
      const tid = this.nextId();
      this.db.transacoes.unshift({
        id: tid,
        code: makeCode("TX", tid),
        contaId: conta.id,
        contaCode: conta.code,
        tipo: "GASTO",
        descricao: s.descricao,
        estabelecimento: s.estabelecimento,
        valor: s.valor,
        dataTransacao: hoje,
        categoriaId: s.categoriaId,
        categoriaCode: s.categoriaCode,
        origem: "pdf",
        statusRevisao: "PENDENTE_REVISAO",
        confiancaIa: s.confiancaIa,
        extratoId,
        saldoAplicado: false,
        vinculo: "NENHUM",
        criadoEm: new Date().toISOString(),
      });
    }

    this.db.extratos.unshift(novoExtrato);
    await this.persist();
    return novoExtrato;
  }

  async removerExtrato(id: number): Promise<Extrato> {
    await this.ensureHydrated();
    const ext = this.db.extratos.find((e) => e.id === id);
    if (!ext) throw new AppError("Extrato não encontrado.", { code: "NOT_FOUND", status: 404 });
    ext.indDelete = "S";
    ext.deletedAt = new Date().toISOString();
    await this.persist();
    return { ...ext };
  }

  async listarCaixinhas(incluirInativas = false): Promise<Caixinha[]> {
    await this.ensureHydrated();
    return this.db.caixinhas.filter((c) => incluirInativas || c.ativa);
  }

  async buscarResumoCaixinhas(params: {
    mes: number;
    ano: number;
    contaId?: number;
  }): Promise<ResumoCaixinhas> {
    await this.ensureHydrated();
    const contasAtivas = this.db.contas.filter(
      (c) => c.ativa && (!params.contaId || c.id === params.contaId),
    );
    const saldoAtual = round2(contasAtivas.reduce((acc, c) => acc + c.saldoAtual, 0));

    const mesPrefix = `${params.ano}-${String(params.mes).padStart(2, "0")}`;
    const caixinhasFiltradas = this.db.caixinhas.filter(
      (c) => c.ativa && (!params.contaId || c.contaId === params.contaId),
    );

    const itens: ResumoCaixinhaItem[] = caixinhasFiltradas.map((cx) => {
      const cat = this.db.categorias.find((k) => k.id === cx.categoriaId);
      const gasto = round2(
        this.db.transacoes
          .filter(
            (t) =>
              t.contaId === cx.contaId &&
              t.categoriaId === cx.categoriaId &&
              t.tipo === "GASTO" &&
              contaNosTotais(t) &&
              t.dataTransacao.startsWith(mesPrefix),
          )
          .reduce((acc, t) => acc + valorAbsoluto(t), 0),
      );

      const valorRestante = round2(Math.max(0, cx.valorPlanejado - gasto));
      const valorExcedente = round2(Math.max(0, gasto - cx.valorPlanejado));
      return {
        id: cx.id,
        code: cx.code,
        contaId: cx.contaId,
        contaCode: cx.contaCode,
        categoriaId: cx.categoriaId,
        categoriaCode: cx.categoriaCode,
        categoriaNome: cat?.nome ?? "Categoria",
        categoriaIcone: cat?.icone ?? "tag",
        categoriaCorHex: cat?.corHex ?? "#5B3CD7",
        categoriaNatureza: cat?.natureza ?? "VARIAVEL",
        valorPlanejado: cx.valorPlanejado,
        valorGasto: gasto,
        valorRestante,
        valorExcedente,
        percentualConsumido: calcularPercentualConsumido(gasto, cx.valorPlanejado),
        status: classificarStatusCaixinha(gasto, cx.valorPlanejado),
        recorrente: cx.recorrente,
        debitoAutomatico: cx.debitoAutomatico,
        diaDebito: cx.diaDebito,
      };
    });

    const totalPlanejado = round2(itens.reduce((acc, i) => acc + i.valorPlanejado, 0));
    const totalGastoEmCaixinhas = round2(itens.reduce((acc, i) => acc + i.valorGasto, 0));
    const totalReservadoRestante = round2(itens.reduce((acc, i) => acc + i.valorRestante, 0));
    const totalExcedente = round2(itens.reduce((acc, i) => acc + i.valorExcedente, 0));
    const totalPendenteRevisao = round2(
      this.db.transacoes
        .filter(
          (t) =>
            (!params.contaId || t.contaId === params.contaId) &&
            t.tipo === "GASTO" &&
            t.statusRevisao === "PENDENTE_REVISAO",
        )
        .reduce((acc, t) => acc + valorAbsoluto(t), 0),
    );

    return {
      mes: params.mes,
      ano: params.ano,
      mesEncerrado: false,
      caixinhas: itens,
      totalPlanejado,
      totalGastoEmCaixinhas,
      totalReservadoRestante,
      totalExcedente,
      totalPendenteRevisao,
      saldoAtual,
      saldoLivre: calcularSaldoLivre(saldoAtual, totalReservadoRestante),
    };
  }

  async criarCaixinha(input: CriarCaixinhaInput): Promise<Caixinha> {
    await this.ensureHydrated();
    const cat = this.db.categorias.find((c) => c.id === input.categoriaId);
    if (input.debitoAutomatico && cat?.natureza !== "FIXO") {
      throw new AppError(
        "Débito automático só pode ser ativado em categorias de gasto fixo.",
        { code: "VALIDATION", status: 400 },
      );
    }
    const id = this.nextId();
    const nova: Caixinha = {
      id,
      code: makeCode("CX", id),
      contaId: input.contaId,
      contaCode: input.contaCode,
      categoriaId: input.categoriaId,
      categoriaCode: input.categoriaCode,
      valorPlanejado: input.valorPlanejado,
      recorrente: input.recorrente ?? true,
      mesReferencia: input.mesReferencia,
      anoReferencia: input.anoReferencia,
      ativa: true,
      debitoAutomatico: Boolean(input.debitoAutomatico),
      diaDebito: input.debitoAutomatico ? (input.diaDebito ?? 10) : null,
    };
    this.db.caixinhas.push(nova);
    await this.persist();
    return nova;
  }

  async atualizarCaixinha(id: number, input: CriarCaixinhaInput): Promise<Caixinha> {
    await this.ensureHydrated();
    const cx = this.db.caixinhas.find((c) => c.id === id);
    if (!cx) throw new AppError("Caixinha não encontrada.", { code: "NOT_FOUND", status: 404 });
    const cat = this.db.categorias.find((c) => c.id === input.categoriaId);
    if (input.debitoAutomatico && cat?.natureza !== "FIXO") {
      throw new AppError(
        "Débito automático só pode ser ativado em categorias de gasto fixo.",
        { code: "VALIDATION", status: 400 },
      );
    }
    cx.valorPlanejado = input.valorPlanejado;
    cx.recorrente = input.recorrente ?? cx.recorrente;
    cx.debitoAutomatico = Boolean(input.debitoAutomatico);
    cx.diaDebito = input.debitoAutomatico ? (input.diaDebito ?? 10) : null;
    await this.persist();
    return { ...cx };
  }

  async removerCaixinha(id: number): Promise<void> {
    await this.ensureHydrated();
    const cx = this.db.caixinhas.find((c) => c.id === id);
    if (cx) cx.ativa = false;
    await this.persist();
  }

  async listarMetas(incluirEncerradas = false): Promise<Meta[]> {
    await this.ensureHydrated();
    return this.db.metas
      .filter((m) => incluirEncerradas || m.status !== "ENCERRADA")
      .map((m) => ({ ...m, competenciasRecentes: m.competenciasRecentes.map((c) => ({ ...c })) }));
  }

  async buscarDetalheMeta(id: number): Promise<DetalheMeta> {
    await this.ensureHydrated();
    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    const movimentos = this.db.movimentosMeta
      .filter((mv) => mv.metaId === id)
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    return { meta: { ...meta }, movimentos };
  }

  async criarMeta(input: CriarMetaInput): Promise<Meta> {
    await this.ensureHydrated();
    const { chave } = getCompetenciaAtual();
    const id = this.nextId();
    const previsao = calcularPrevisaoConclusao({
      valorGuardado: 0,
      valorAlvo: input.valorAlvo,
      valorMensal: input.valorMensal,
    });
    const nova: Meta = {
      id,
      code: makeCode("MT", id),
      contaId: input.contaId,
      contaCode: input.contaCode,
      nome: input.nome.trim(),
      icone: input.icone ?? "target",
      corHex: input.corHex ?? "#5B3CD7",
      valorAlvo: input.valorAlvo,
      valorMensal: input.valorMensal,
      valorGuardado: 0,
      diaDeposito: input.diaDeposito,
      dataLimite: input.dataLimite ?? null,
      status: "ATIVA",
      estadoMesAtual: "PENDENTE",
      competenciasRecentes: [{ competencia: chave, estado: "PENDENTE" }],
      previsaoConclusao: previsao?.chave ?? null,
      criadoEm: new Date().toISOString(),
    };
    this.db.metas.unshift(nova);
    await this.persist();
    return nova;
  }

  async atualizarMeta(id: number, input: CriarMetaInput): Promise<Meta> {
    await this.ensureHydrated();
    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    meta.nome = input.nome.trim();
    meta.valorAlvo = input.valorAlvo;
    meta.valorMensal = input.valorMensal;
    meta.diaDeposito = input.diaDeposito;
    meta.dataLimite = input.dataLimite ?? null;
    if (meta.valorGuardado >= meta.valorAlvo) {
      meta.status = "CONCLUIDA";
    }
    const prev = calcularPrevisaoConclusao(meta);
    meta.previsaoConclusao = prev?.chave ?? null;
    await this.persist();
    return { ...meta };
  }

  async depositarMesMeta(id: number, idempotencyKey: string): Promise<MovimentoMeta> {
    await this.ensureHydrated();
    const cached = this.db.usedIdempotencyKeys[`meta-dep:${idempotencyKey}`] as
      | MovimentoMeta
      | undefined;
    if (cached) return cached;

    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (!podeMarcarCheckMes(meta)) {
      throw new AppError("Este mês já foi depositado ou a meta não está ativa.", {
        code: "CONFLICT",
        status: 409,
      });
    }

    const conta = this.db.contas.find((c) => c.id === meta.contaId);
    const valor = calcularValorProximoDeposito(meta);
    if (!conta || conta.saldoAtual < valor) {
      throw new AppError("Saldo insuficiente na conta vinculada para este depósito.", {
        code: "VALIDATION",
        status: 400,
      });
    }

    conta.saldoAtual = round2(conta.saldoAtual - valor);
    conta.saldoEconomias = round2(conta.saldoEconomias + valor);
    meta.valorGuardado = round2(meta.valorGuardado + valor);
    meta.estadoMesAtual = "DEPOSITADO";
    if (meta.valorGuardado >= meta.valorAlvo) {
      meta.status = "CONCLUIDA";
    }

    const { chave } = getCompetenciaAtual();
    const movId = this.nextId();
    const mov: MovimentoMeta = {
      id: movId,
      code: makeCode("MM", movId),
      metaId: meta.id,
      metaCode: meta.code,
      contaId: conta.id,
      contaCode: conta.code,
      tipo: "DEPOSITO_MENSAL",
      valor,
      competencia: chave,
      automatico: false,
      revogado: false,
      criadoEm: new Date().toISOString(),
    };

    const idx = meta.competenciasRecentes.findIndex((c) => c.competencia === chave);
    if (idx >= 0) {
      meta.competenciasRecentes[idx] = {
        competencia: chave,
        estado: "DEPOSITADO",
        valor,
        movimentoId: mov.id,
        movimentoCode: mov.code,
      };
    } else {
      meta.competenciasRecentes.push({
        competencia: chave,
        estado: "DEPOSITADO",
        valor,
        movimentoId: mov.id,
        movimentoCode: mov.code,
      });
    }

    const prev = calcularPrevisaoConclusao(meta);
    meta.previsaoConclusao = prev?.chave ?? null;

    const trxId = this.nextId();
    this.db.transacoes.unshift({
      id: trxId,
      code: makeCode("TX", trxId),
      contaId: conta.id,
      contaCode: conta.code,
      tipo: "GASTO",
      descricao: `Depósito mensal · ${meta.nome}`,
      estabelecimento: `Meta · ${meta.nome}`,
      valor,
      dataTransacao: getHojeISO(),
      origem: "manual",
      statusRevisao: "CONFIRMADA",
      vinculo: "META_DEPOSITO",
      vinculoId: meta.id,
      vinculoCode: meta.code,
      criadoEm: new Date().toISOString(),
    });

    this.db.movimentosMeta.unshift(mov);
    this.db.usedIdempotencyKeys[`meta-dep:${idempotencyKey}`] = mov;
    await this.persist();
    return mov;
  }

  async aportarMeta(
    id: number,
    input: AporteMetaInput,
    idempotencyKey: string,
  ): Promise<MovimentoMeta> {
    await this.ensureHydrated();
    const cached = this.db.usedIdempotencyKeys[`meta-ap:${idempotencyKey}`] as
      | MovimentoMeta
      | undefined;
    if (cached) return cached;

    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    const conta = this.db.contas.find((c) => c.id === meta.contaId);
    if (!conta || conta.saldoAtual < input.valor) {
      throw new AppError("Saldo insuficiente na conta vinculada.", {
        code: "VALIDATION",
        status: 400,
      });
    }

    conta.saldoAtual = round2(conta.saldoAtual - input.valor);
    conta.saldoEconomias = round2(conta.saldoEconomias + input.valor);
    meta.valorGuardado = round2(meta.valorGuardado + input.valor);
    if (meta.valorGuardado >= meta.valorAlvo) meta.status = "CONCLUIDA";

    const movId = this.nextId();
    const mov: MovimentoMeta = {
      id: movId,
      code: makeCode("MA", movId),
      metaId: meta.id,
      metaCode: meta.code,
      contaId: conta.id,
      contaCode: conta.code,
      tipo: "APORTE",
      valor: input.valor,
      justificativa: input.justificativa ?? null,
      criadoEm: new Date().toISOString(),
    };
    this.db.movimentosMeta.unshift(mov);
    this.db.usedIdempotencyKeys[`meta-ap:${idempotencyKey}`] = mov;
    await this.persist();
    return mov;
  }

  async resgatarMeta(
    id: number,
    input: ResgateMetaInput,
    idempotencyKey: string,
  ): Promise<MovimentoMeta> {
    await this.ensureHydrated();
    const cached = this.db.usedIdempotencyKeys[`meta-res:${idempotencyKey}`] as
      | MovimentoMeta
      | undefined;
    if (cached) return cached;

    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (input.justificativa.trim().length < 10) {
      throw new AppError("Informe uma justificativa com pelo menos 10 caracteres.", {
        code: "VALIDATION",
        status: 400,
      });
    }
    if (meta.valorGuardado < input.valor) {
      throw new AppError("Saldo guardado insuficiente na meta.", {
        code: "VALIDATION",
        status: 400,
      });
    }

    const conta = this.db.contas.find((c) => c.id === (input.contaDestinoId ?? meta.contaId));
    if (conta) {
      conta.saldoAtual = round2(conta.saldoAtual + input.valor);
      conta.saldoEconomias = round2(Math.max(0, conta.saldoEconomias - input.valor));
    }
    meta.valorGuardado = round2(meta.valorGuardado - input.valor);
    if (meta.status === "CONCLUIDA" && meta.valorGuardado < meta.valorAlvo) {
      meta.status = "ATIVA";
    }

    const movId = this.nextId();
    const mov: MovimentoMeta = {
      id: movId,
      code: makeCode("MR", movId),
      metaId: meta.id,
      metaCode: meta.code,
      contaId: conta?.id ?? meta.contaId,
      contaCode: conta?.code ?? meta.contaCode,
      tipo: "RESGATE",
      valor: input.valor,
      justificativa: input.justificativa,
      criadoEm: new Date().toISOString(),
    };
    this.db.movimentosMeta.unshift(mov);
    this.db.usedIdempotencyKeys[`meta-res:${idempotencyKey}`] = mov;
    await this.persist();
    return mov;
  }

  async revogarMovimentoMeta(
    id: number,
    movimentoId: number,
    input: RevogarMetaInput,
    idempotencyKey: string,
  ): Promise<MovimentoMeta> {
    await this.ensureHydrated();
    const original = this.db.movimentosMeta.find((m) => m.id === movimentoId && m.metaId === id);
    if (!original) throw new AppError("Movimento não encontrado.", { code: "NOT_FOUND", status: 404 });
    original.revogado = true;
    const meta = this.db.metas.find((m) => m.id === id);
    if (meta && original.competencia === getCompetenciaAtual().chave) {
      meta.estadoMesAtual = "REVOGADO";
    }
    return this.resgatarMeta(
      id,
      { valor: original.valor, justificativa: input.justificativa },
      idempotencyKey,
    );
  }

  async alterarStatusMeta(id: number, status: "ATIVA" | "PAUSADA" | "ENCERRADA"): Promise<Meta> {
    await this.ensureHydrated();
    const meta = this.db.metas.find((m) => m.id === id);
    if (!meta) throw new AppError("Meta não encontrada.", { code: "NOT_FOUND", status: 404 });
    if (status === "ENCERRADA" && meta.valorGuardado > 0) {
      const conta = this.db.contas.find((c) => c.id === meta.contaId);
      if (conta) {
        conta.saldoAtual = round2(conta.saldoAtual + meta.valorGuardado);
        conta.saldoEconomias = round2(Math.max(0, conta.saldoEconomias - meta.valorGuardado));
      }
      meta.valorGuardado = 0;
    }
    meta.status = status;
    await this.persist();
    return { ...meta };
  }

  async gerarAnaliseIa(input: GerarAnaliseIaInput): Promise<AnaliseFinanceiraIA> {
    await this.ensureHydrated();
    return {
      ...this.db.analiseIa,
      geradaEm: new Date().toISOString(),
      emCache: !input.forcarAtualizacao,
    };
  }

  async listarNotificacoes(): Promise<Notificacao[]> {
    await this.ensureHydrated();
    return [...this.db.notificacoes];
  }
}

export const demoStore = new DemoStore();
