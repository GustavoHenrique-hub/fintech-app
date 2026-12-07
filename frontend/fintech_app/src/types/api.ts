// Tipos das respostas e requisições da API Spring Boot.
//
// Espelham os records *ResponseDTO / *RequestDTO do backend
// (backend/fintech_app/src/main/java/.../adapters/in/web/**/dto).
// Convenções de serialização do Jackson:
//   - Long / Short / int    → number
//   - BigDecimal            → number (o Jackson serializa como número JSON)
//   - LocalDate             → string "yyyy-MM-dd"
//   - OffsetDateTime / LocalDateTime → string ISO 8601
// Se um DTO mudar no backend, ajuste aqui: o compilador aponta cada tela afetada.

/** "yyyy-MM-dd" (LocalDate). */
export type DataISO = string;
/** Data e hora ISO 8601 (OffsetDateTime / LocalDateTime). */
export type DataHoraISO = string;
/** "S" | "N": indicador de remoção lógica / estorno usado no banco. */
export type IndicadorSN = "S" | "N";

// ── Auth ───────────────────────────────────────────────────────────────
export interface LoginRequest {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  idUsuario: number;
  usuarioCode: string;
  expiraEm: DataHoraISO;
}

/** Sessão guardada no localStorage pelo AuthContext. */
export interface SessaoUsuario {
  idUsuario: number;
  usuarioCode: string;
  expiraEm: DataHoraISO;
}

// ── Usuário ────────────────────────────────────────────────────────────
export interface Usuario {
  id: number;
  usercode: string;
  cpf: string | null;
  nome: string;
  email: string;
  telefone: string | null;
  telegramChatId: number | null;
  whatsappChatId: number | null;
  emailVerificado: boolean | null;
  dataNascimento: DataISO | null;
}

export interface UsuarioRequest {
  /** Opcional: o app ainda não pede CPF (sem open finance). */
  cpf?: string | null;
  nome: string;
  email: string;
  senha: string;
  telefone?: string | null;
  telegramChatId?: number | null;
  whatsappChatId?: number | null;
  emailVerificado?: boolean | null;
  dataNascimento?: DataISO | null;
}

export interface AtualizarUsuarioRequest {
  telefone?: string | null;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

export interface CodigoVinculoTelegram {
  codigo: string;
  link: string | null;
  botUsername: string | null;
  expiraEm: DataHoraISO;
}

// ── Banco / Conta ──────────────────────────────────────────────────────
export interface Banco {
  id: number;
  code: string;
  nome: string;
  descricao: string | null;
  corHex: string | null;
  icone: string | null;
}

export type BancoRequest = Pick<Banco, "nome"> & Partial<Pick<Banco, "descricao" | "corHex" | "icone">>;

export type TipoConta = "corrente" | "poupanca" | "cartao" | "dinheiro" | "investimento";

export interface ContaFinanceiraDTO {
  id: number;
  code: string;
  usuarioId: number;
  tipo: TipoConta;
  bancoId: number;
  bancoCode: string;
  saldoInicial: number;
  saldoAtual: number;
  saldoEconomias: number;
  padrao: boolean;
  ativa: boolean;
  indDelete: IndicadorSN;
  criadoEm: DataHoraISO;
  deletedAt: DataHoraISO | null;
}

/** Conta enriquecida pelo hook useContas com os dados do banco do catálogo. */
export interface ContaFinanceira extends ContaFinanceiraDTO {
  banco: string;
  corHex: string | null;
  icone: string | null;
  nome: string;
}

export interface ContaFinanceiraRequest {
  usuarioId: number;
  usuarioCode: string;
  tipo: TipoConta;
  bancoId: number;
  bancoCode: string;
  saldoInicial: number;
  padrao: boolean;
}

// ── Economias ──────────────────────────────────────────────────────────
export interface MovimentacaoEconomia {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  tipo: "APORTE" | "RESGATE";
  valor: number;
  descricao: string | null;
  dataMovimentacao: DataHoraISO;
  criadoEm: DataHoraISO;
}

export interface EconomiaRequest {
  valor: number;
  descricao?: string;
}

// ── Categoria ──────────────────────────────────────────────────────────
export type TipoCategoria = "GASTO" | "RECEITA" | "AMBOS";

export interface Categoria {
  id: number;
  code: string;
  nome: string;
  tipo: TipoCategoria;
  icone: string | null;
  corHex: string | null;
  padrao: boolean;
  parentId?: number | null;
  /** Só em despesa: FIXO (mesmo valor todo mês) ou VARIAVEL. Receita: null. */
  natureza?: NaturezaCategoria | null;
  /** Categoria interna (ex.: "Metas"): não aparece para o usuário escolher. */
  sistema?: boolean;
}

export type NaturezaCategoria = "FIXO" | "VARIAVEL";

export interface CriarCategoriaRequest {
  nome: string;
  tipo: TipoCategoria;
  icone?: string;
  corHex?: string;
  natureza?: NaturezaCategoria;
}

// ── Transação ──────────────────────────────────────────────────────────
export type TipoTransacao = "RECEITA" | "GASTO";
/** StatusRevisaoTransacao do backend. */
export type StatusRevisao =
  | "EXTRAIDA" | "CLASSIFICADA" | "PENDENTE_REVISAO" | "CONFIRMADA" | "IGNORADA" | "ARQUIVADA";
export type OrigemTransacao = "manual" | "pdf" | "api" | "importado" | "sistema";
/** De onde, dentro do app, a transação nasceu. META_* não contam como receita nem gasto. */
export type VinculoTransacao = "NENHUM" | "META_DEPOSITO" | "META_RETIRADA" | "CAIXINHA_DEBITO_AUTO";

export interface Transacao {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  indEstorno: IndicadorSN | null;
  tipo: TipoTransacao;
  descricao: string | null;
  valor: number;
  dataTransacao: DataISO;
  categoriaId: number | null;
  estabelecimento: string | null;
  origem: OrigemTransacao;
  statusRevisao: StatusRevisao;
  confiancaIa: number | null;
  recorrente: boolean;
  criadoEm: DataHoraISO;
  estornadoAt: DataHoraISO | null;
  categoriaCode: string | null;
  observacao: string | null;
  extratoId: number | null;
  atualizadoEm: DataHoraISO | null;
  saldoAplicado: boolean;
  /** Só em estornos (indEstorno = "S"): id da transação original que foi revertida. */
  transacaoEstornadaId?: number | null;
  /** Meta ou caixinha que gerou a linha. Ausente em respostas antigas = NENHUM. */
  vinculo?: VinculoTransacao;
  vinculoId?: number | null;
  vinculoCode?: string | null;
}

export interface TransacaoRequest {
  contaId: number;
  contaCode: string;
  descricao?: string | null;
  valor: number;
  dataTransacao: DataISO;
  categoriaId: number;
  categoriaCode: string;
  estabelecimento?: string | null;
  /** @NotBlank no backend. */
  origem: OrigemTransacao;
  observacao?: string | null;
}

export interface EstornarTransacaoRequest {
  contaId: number;
  contaCode: string;
}

/** Destino da revisão. ECONOMIA converte o valor em aporte nas economias da conta. */
export type DestinoRevisao = TipoTransacao | "ECONOMIA";

export interface RevisarTransacaoRequest {
  destino: DestinoRevisao;
  categoriaId: number | null;
  categoriaCode: string | null;
}

export interface RevisarLoteItem extends RevisarTransacaoRequest {
  id: number;
  code: string;
}

export interface FalhaRevisao {
  id: number;
  code: string;
  erro: string;
}

export interface RevisarLoteResponse {
  revisadas: Transacao[];
  falhas: FalhaRevisao[];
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

// ── Caixinhas de orçamento ─────────────────────────────────────────────
/** StatusCaixinha do backend: < 80% · 80–99,99% · exatamente 100% · acima de 100%. */
export type StatusCaixinha = "DENTRO_DO_LIMITE" | "PROXIMO_DO_LIMITE" | "LIMITE_ALCANCADO" | "ESTOURADA";

/** CaixinhaResponseDTO. */
export interface Caixinha {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  valorPlanejado: number;
  /** true: vale de mesReferencia/anoReferencia em diante; false: só naquele mês. */
  recorrente: boolean;
  mesReferencia: number;
  anoReferencia: number;
  ativa: boolean;
  /** Gasto fixo lançado sozinho no dia do débito, se o gasto do mês não aparecer. */
  debitoAutomatico?: boolean;
  diaDebito?: number | null;
  criadoEm: DataHoraISO;
  atualizadoEm: DataHoraISO | null;
}

/** CaixinhaRequestDTO (POST e PUT). */
export interface CaixinhaRequest {
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  valorPlanejado: number;
  recorrente: boolean;
  mesReferencia: number;
  anoReferencia: number;
  /** Só no PUT: false desativa, true reativa. */
  ativa?: boolean;
  /** Só para categoria de natureza FIXO. */
  debitoAutomatico?: boolean;
  /** 1–28, obrigatório com debitoAutomatico. */
  diaDebito?: number | null;
}

/** ResumoCaixinhasResponseDTO.ItemDTO. */
export interface ResumoCaixinhaItem {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  categoriaId: number;
  categoriaCode: string;
  categoriaNome: string | null;
  categoriaIcone: string | null;
  categoriaCorHex: string | null;
  recorrente: boolean;
  valorPlanejado: number;
  /** Despesas já efetivadas na categoria, na conta da caixinha. */
  valorGasto: number;
  /** Importadas ainda não confirmadas — não abatem a reserva. */
  gastoPendenteRevisao: number;
  /** max(0, planejado − gasto); zero em mês encerrado. */
  reservaRestante: number;
  /** max(0, gasto − planejado). */
  valorExcedente: number;
  /** gasto / planejado × 100 (pode passar de 100). */
  percentualConsumido: number;
  status: StatusCaixinha;
}

export interface ResumoCaixinhasConta {
  contaId: number;
  contaCode: string;
  bancoId: number;
  bancoCode: string;
  saldoAtual: number;
  totalReservado: number;
  saldoLivre: number;
}

/** GET /caixinhas/resumo?mes=&ano=[&contaId=&contaCode=] */
export interface ResumoCaixinhas {
  mes: number;
  ano: number;
  mesEncerrado: boolean;
  caixinhas: ResumoCaixinhaItem[];
  contas: ResumoCaixinhasConta[];
  totalPlanejado: number;
  totalGastoEmCaixinhas: number;
  totalReservadoRestante: number;
  totalExcedente: number;
  totalPendenteRevisao: number;
  /** Saldo disponível das contas consideradas (sem economias). */
  saldoAtual: number;
  /** saldoAtual − totalReservadoRestante: o que realmente sobra. */
  saldoLivre: number;
}

// ── Cancelamento / estorno ─────────────────────────────────────────────
export interface MotivoCancelamento {
  id: number;
  code: string;
  descricao: string;
  origemPermitida: string;
  ativo: boolean;
}

export interface TransacaoCancelada {
  id: number;
  transacaoId: number;
  motivoId: number;
  canceladoPor: string;
  valorOriginal: number;
  observacao: string | null;
  canceladoEm: DataHoraISO;
}

export interface CancelarTransacaoRequest {
  transacaoId: number;
  motivoId: number;
  canceladoPor: string;
  valorOriginal: number;
  observacao?: string | null;
  ipOrigem?: string | null;
}

// ── Extrato ────────────────────────────────────────────────────────────
export type StatusExtrato =
  | "upload_recebido" | "validando" | "na_fila" | "extraindo" | "classificando"
  | "aguardando_ia" | "pendente_revisao" | "parcialmente_revisado" | "concluido"
  | "erro_formato" | "erro_extracao" | "erro_classificacao" | "erro_timeout"
  | "cancelado" | "reprocessando";

export interface Extrato {
  id: number;
  code: string;
  usuarioId: number;
  contaId: number | null;
  transacaoId: number | null;
  arquivoNome: string;
  bancoDetectado: string | null;
  periodoInicio: DataISO | null;
  periodoFim: DataISO | null;
  status: StatusExtrato;
  totalLancamentos: number;
  lancamentosConfirmados: number;
  lancamentosPendentes: number;
  indDelete: IndicadorSN;
  criadoEm: DataHoraISO;
  deletedAt: DataHoraISO | null;
}

export interface ExtratoRequest {
  usuarioId: number;
  contaId: number;
  arquivoNome: string;
  arquivoUuid: string;
  hashArquivo: string;
}

// ── Snapshot / notificação / LGPD ──────────────────────────────────────
export interface SnapshotFinanceiro {
  id: number;
  usuarioId: number;
  contaId: number | null;
  ano: number;
  mes: number;
  saldoInicial: number;
  totalReceitas: number;
  totalGastos: number;
  saldoFinal: number;
  fechado: boolean;
}

export interface Notificacao {
  id: number;
  usuarioId: number;
  canal: string;
  tipo: string;
  titulo: string;
  mensagem: string;
  enviada: boolean;
  enviadaEm: DataHoraISO | null;
  criadoEm: DataHoraISO;
}

export interface CriarNotificacaoRequest {
  usuarioId: number;
  canal: string;
  tipo: string;
  titulo: string;
  mensagem: string;
}

export interface ConsentimentoLgpd {
  id: number;
  usuarioId: number;
  tipo: string;
  versaoPolitica: string;
  consentido: boolean;
  criadoEm: DataHoraISO;
  revogadoEm: DataHoraISO | null;
}

export interface ConsentimentoLgpdRequest {
  usuarioId: number;
  tipo: string;
  versaoPolitica: string;
  consentido: boolean;
  ipOrigem?: string | null;
}

// ── Metas de economia ──────────────────────────────────────────────────
export type StatusMeta = "ATIVA" | "PAUSADA" | "CONCLUIDA" | "ENCERRADA";
/** Estado do "check" de cada mês da meta. */
export type EstadoCompetenciaMeta =
  | "PENDENTE" | "DEPOSITADO" | "DEPOSITADO_AUTO" | "ATRASADO" | "REVOGADO" | "PULADO" | "PAUSADO";
export type TipoMovimentoMeta = "DEPOSITO_MENSAL" | "APORTE" | "REVOGACAO" | "RESGATE";

export interface CompetenciaMeta {
  /** "2026-12" */
  competencia: string;
  estado: EstadoCompetenciaMeta;
  valor: number | null;
  movimentoId: number | null;
  movimentoCode: string | null;
}

/** MetaResponseDTO. */
export interface Meta {
  id: number;
  code: string;
  nome: string;
  icone: string | null;
  corHex: string | null;
  contaId: number;
  contaCode: string;
  valorAlvo: number;
  valorMensal: number;
  diaDeposito: number;
  dataLimite: DataISO | null;
  valorGuardado: number;
  faltante: number;
  percentual: number;
  status: StatusMeta;
  inicio: string;
  estadoMesAtual: EstadoCompetenciaMeta;
  podeMarcarMes: boolean;
  valorDoProximoDeposito: number;
  mesesRestantes: number;
  previsaoConclusao: string | null;
  valorMensalParaPrazo: number | null;
  noPrazo: boolean | null;
  revogacoesRestantesNoMes: number;
  competencias: CompetenciaMeta[];
}

export interface MovimentoMeta {
  id: number;
  code: string;
  tipo: TipoMovimentoMeta;
  valor: number;
  competencia: string;
  automatico: boolean;
  justificativa: string | null;
  contaId: number;
  contaCode: string;
  movimentoRevogadoId: number | null;
  revogadoEm: DataHoraISO | null;
  transacaoId: number | null;
  transacaoCode: string | null;
  criadoEm: DataHoraISO;
}

export interface DetalheMeta {
  meta: Meta;
  movimentos: MovimentoMeta[];
}

/** MetaRequestDTO (POST e PUT). */
export interface MetaRequest {
  contaId: number;
  contaCode: string;
  nome: string;
  icone?: string | null;
  corHex?: string | null;
  valorAlvo: number;
  valorMensal: number;
  diaDeposito: number;
  dataLimite?: DataISO | null;
}
