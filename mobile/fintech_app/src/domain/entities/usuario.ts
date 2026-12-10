import type { DataHoraISO, DataISO } from "./common";

export interface Usuario {
  id: number;
  usercode: string;
  cpf?: string | null;
  nome: string;
  email: string;
  telefone?: string | null;
  telegramChatId?: string | null;
  whatsappChatId?: string | null;
  emailVerificado: boolean;
  dataNascimento?: DataISO | null;
}

export interface SessaoUsuario {
  idUsuario: number;
  usuarioCode: string;
  expiraEm: DataHoraISO;
  isDemo?: boolean;
}

export interface LoginCredentials {
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  idUsuario: number;
  usuarioCode: string;
  expiraEm: DataHoraISO;
}

export interface CadastroUsuarioInput {
  nome: string;
  email: string;
  senha: string;
  telefone?: string;
  dataNascimento: DataISO;
  cpf?: string;
}

export interface AtualizarUsuarioInput {
  email?: string;
  telefone?: string;
}

export interface AlterarSenhaInput {
  senhaAtual: string;
  novaSenha: string;
}

export interface CodigoVinculoTelegram {
  codigo: string;
  link: string;
  botUsername: string;
  expiraEm: DataHoraISO;
}
