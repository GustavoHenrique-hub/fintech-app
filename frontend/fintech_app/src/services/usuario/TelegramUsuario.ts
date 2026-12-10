// Vínculo do Telegram com a conta do usuário logado.
//
// Backend: TelegramVinculoController. O usuário vem da sessão (Bearer), não do path.
import { api, apiUnwrap } from "../api";
import type { CodigoVinculoTelegram } from "@/types/api";

/**
 * POST /usuarios/me/telegram/codigo-vinculo — gera código de uso único (10 min).
 * Exige consentimento LGPD `bot_telegram` ativo.
 * @returns {Promise<{codigo: string, link: string|null, botUsername: string|null, expiraEm: string}>}
 */
export function gerarCodigoVinculoTelegram(): Promise<CodigoVinculoTelegram> {
  return apiUnwrap<CodigoVinculoTelegram>(api.post("/usuarios/me/telegram/codigo-vinculo"));
}

/** DELETE /usuarios/me/telegram — remove o chat vinculado. */
export function desvincularTelegram(): Promise<void> {
  return apiUnwrap<void>(api.delete("/usuarios/me/telegram"));
}
