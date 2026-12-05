// GET endpoint do recurso /consentimentos.
//
// Backend: ConsentimentoLgpdController. Response: ConsentimentoLgpdResponseDTO[].
// Usa enum TipoConsentimentoLgpd.
import { api, apiUnwrap } from "../api";
import type { ConsentimentoLgpd } from "@/types/api";

/** Lista o histórico completo de consentimentos LGPD de um usuário. */
export function listarPorUsuario(usuarioId: number): Promise<ConsentimentoLgpd[]> {
  return apiUnwrap<ConsentimentoLgpd[]>(api.get(`/consentimentos/usuario/${usuarioId}`));
}
