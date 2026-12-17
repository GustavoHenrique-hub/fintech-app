import type {
  AlterarSenhaInput,
  AnaliseFinanceiraIA,
  AporteMetaInput,
  AtualizarUsuarioInput,
  Banco,
  CadastroUsuarioInput,
  Caixinha,
  Categoria,
  CodigoVinculoTelegram,
  ConsentimentoLgpd,
  ContaFinanceira,
  CriarCaixinhaInput,
  CriarCategoriaInput,
  CriarContaInput,
  CriarMetaInput,
  CriarTransacaoInput,
  DetalheMeta,
  Extrato,
  GerarAnaliseIaInput,
  LoginCredentials,
  LoginResponse,
  Meta,
  MovimentacaoEconomia,
  MovimentarEconomiaInput,
  MovimentoMeta,
  Notificacao,
  RegistrarConsentimentoInput,
  ResgateMetaInput,
  ResumoCaixinhas,
  ResumoPeriodo,
  RevisarLoteItemInput,
  RevisarLoteResponse,
  RevisarTransacaoInput,
  RevogarMetaInput,
  Transacao,
  UploadExtratoInput,
  Usuario,
} from "../entities";

export interface AuthRepository {
  login(credentials: LoginCredentials): Promise<LoginResponse>;
  logout(): Promise<void>;
}

export interface UsuarioRepository {
  cadastrar(input: CadastroUsuarioInput): Promise<Usuario>;
  buscarMe(): Promise<Usuario>;
  buscarPorId(id: number): Promise<Usuario>;
  atualizar(id: number, input: AtualizarUsuarioInput): Promise<Usuario>;
  alterarSenha(id: number, input: AlterarSenhaInput): Promise<void>;
  excluirConta(senhaAtual: string): Promise<void>;
  gerarCodigoTelegram(): Promise<CodigoVinculoTelegram>;
  desvincularTelegram(): Promise<void>;
}

export interface ContaRepository {
  listarBancos(): Promise<Banco[]>;
  listarPorUsuario(usuarioId: number): Promise<ContaFinanceira[]>;
  criar(input: CriarContaInput): Promise<ContaFinanceira>;
  remover(id: number, code: string): Promise<void>;
  listarEconomias(id: number, code: string): Promise<MovimentacaoEconomia[]>;
  aportarEconomia(id: number, code: string, input: MovimentarEconomiaInput): Promise<MovimentacaoEconomia>;
  resgatarEconomia(id: number, code: string, input: MovimentarEconomiaInput): Promise<MovimentacaoEconomia>;
}

export interface CategoriaRepository {
  listarPadrao(): Promise<Categoria[]>;
  criar(input: CriarCategoriaInput): Promise<Categoria>;
}

export interface TransacaoRepository {
  listarPorUsuario(usuarioId: number): Promise<Transacao[]>;
  listarPorConta(contaId: number): Promise<Transacao[]>;
  listarPorExtrato(extratoId: number): Promise<Transacao[]>;
  criar(input: CriarTransacaoInput, idempotencyKey: string): Promise<Transacao>;
  estornar(id: number, code: string, contaId: number, contaCode: string): Promise<Transacao>;
  revisar(id: number, code: string, input?: RevisarTransacaoInput): Promise<Transacao>;
  revisarLote(itens: RevisarLoteItemInput[]): Promise<RevisarLoteResponse>;
  desfazerRevisao(id: number, code: string): Promise<Transacao>;
  buscarResumoPeriodo(params: {
    usuarioId: number;
    usuarioCode: string;
    contaId: number;
    contaCode: string;
    inicio: string;
    fim: string;
  }): Promise<ResumoPeriodo>;
}

export interface ExtratoRepository {
  listarPorUsuario(usuarioId: number): Promise<Extrato[]>;
  upload(input: UploadExtratoInput): Promise<Extrato>;
  reenviar(id: number, code: string): Promise<Extrato>;
  cancelar(id: number, code: string): Promise<Extrato>;
  remover(id: number, code: string): Promise<Extrato>;
}

export interface CaixinhaRepository {
  listar(incluirInativas?: boolean): Promise<Caixinha[]>;
  buscarResumo(params: {
    mes: number;
    ano: number;
    contaId?: number;
    contaCode?: string;
  }): Promise<ResumoCaixinhas>;
  criar(input: CriarCaixinhaInput): Promise<Caixinha>;
  atualizar(id: number, code: string, input: CriarCaixinhaInput): Promise<Caixinha>;
  remover(id: number, code: string): Promise<void>;
}

export interface MetaRepository {
  listar(incluirEncerradas?: boolean): Promise<Meta[]>;
  buscarDetalhe(id: number, code: string): Promise<DetalheMeta>;
  criar(input: CriarMetaInput): Promise<Meta>;
  atualizar(id: number, code: string, input: CriarMetaInput): Promise<Meta>;
  depositarMes(id: number, code: string, idempotencyKey: string): Promise<MovimentoMeta>;
  aportar(id: number, code: string, input: AporteMetaInput, idempotencyKey: string): Promise<MovimentoMeta>;
  resgatar(id: number, code: string, input: ResgateMetaInput, idempotencyKey: string): Promise<MovimentoMeta>;
  revogarMovimento(
    id: number,
    code: string,
    movimentoId: number,
    movimentoCode: string,
    input: RevogarMetaInput,
    idempotencyKey: string,
  ): Promise<MovimentoMeta>;
  pausar(id: number, code: string): Promise<Meta>;
  retomar(id: number, code: string): Promise<Meta>;
  encerrar(id: number, code: string, contaDestinoId?: number, contaDestinoCode?: string): Promise<Meta>;
}

export interface AnaliseIaRepository {
  gerar(input: GerarAnaliseIaInput): Promise<AnaliseFinanceiraIA>;
}

export interface NotificacaoRepository {
  listarPorUsuario(usuarioId: number): Promise<Notificacao[]>;
}

export interface ConsentimentoRepository {
  listarPorUsuario(usuarioId: number): Promise<ConsentimentoLgpd[]>;
  registrar(input: RegistrarConsentimentoInput): Promise<ConsentimentoLgpd>;
}

export interface RepositorySet {
  auth: AuthRepository;
  usuario: UsuarioRepository;
  conta: ContaRepository;
  categoria: CategoriaRepository;
  transacao: TransacaoRepository;
  extrato: ExtratoRepository;
  caixinha: CaixinhaRepository;
  meta: MetaRepository;
  analiseIa: AnaliseIaRepository;
  notificacao: NotificacaoRepository;
  consentimento: ConsentimentoRepository;
}
