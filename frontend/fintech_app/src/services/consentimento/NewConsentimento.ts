// POST /consentimentos — registra consentimento ou revogação LGPD.
//
// Backend: ConsentimentoLgpdController#registrar.
// Request: ConsentimentoLgpdRequestDTO  Response: ConsentimentoLgpdResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { ConsentimentoLgpd, ConsentimentoLgpdRequest } from "@/types/api";

/**
 * @param {object} dto ConsentimentoLgpdRequestDTO
 *   { usuarioId, tipo: TipoConsentimentoLgpd, aceito: boolean, versao, ip?, userAgent? }
 */
export function registrar(dto: ConsentimentoLgpdRequest): Promise<ConsentimentoLgpd> {
  return apiUnwrap<ConsentimentoLgpd>(api.post("/consentimentos", dto));
}
