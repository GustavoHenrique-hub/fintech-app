import type { DataHoraISO } from "./common";

export type CanalNotificacao = "whatsapp" | "telegram" | "email" | "push";

export interface Notificacao {
  id: number;
  usuarioId: number;
  canal: CanalNotificacao;
  tipo: string;
  titulo?: string | null;
  mensagem?: string | null;
  enviada: boolean;
  enviadaEm?: DataHoraISO | null;
  criadoEm: DataHoraISO;
  lida?: boolean;
}

export type TipoConsentimentoLgpd =
  | "tratamento_dados_financeiros"
  | "uso_ia"
  | "armazenamento_extrato"
  | "bot_whatsapp"
  | "bot_telegram";

export interface ConsentimentoLgpd {
  id: number;
  usuarioId: number;
  tipo: TipoConsentimentoLgpd;
  versaoPolitica: string;
  consentido: boolean;
  criadoEm: DataHoraISO;
  revogadoEm?: DataHoraISO | null;
}

export interface RegistrarConsentimentoInput {
  usuarioId: number;
  tipo: TipoConsentimentoLgpd;
  versaoPolitica: string;
  consentido: boolean;
}
