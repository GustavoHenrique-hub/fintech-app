// POST /transacoes-canceladas — registra cancelamento de transação.
//
// Backend: TransacaoCanceladaController#criar.
// Request: CancelarTransacaoRequestDTO  Response: TransacaoCanceladaResponseDTO (HTTP 201).
// Usa enum CanceladoPor.
import { api, apiUnwrap } from "../api";
import type { CancelarTransacaoRequest, TransacaoCancelada } from "@/types/api";

/**
 * @param {object} dto CancelarTransacaoRequestDTO
 *   { transacaoId, motivoCancelamentoId, canceladoPor: CanceladoPor,
 *     observacao?, usuarioCanceladorId }
 */
export function criar(dto: CancelarTransacaoRequest): Promise<TransacaoCancelada> {
  return apiUnwrap<TransacaoCancelada>(api.post("/transacoes-canceladas", dto));
}
