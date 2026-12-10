// POST /contas — cadastra nova conta financeira (vínculo usuário-banco).
//
// Backend: ContaFinanceiraController#criar.
// Request: ContaFinanceiraRequestDTO  Response: ContaFinanceiraResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { ContaFinanceiraDTO, ContaFinanceiraRequest } from "@/types/api";

/**
 * @param {object} dto ContaFinanceiraRequestDTO
 *   { usuarioId, bancoId, nome, tipo: TipoConta, saldoInicial?, padrao?, ativa? }
 */
export function criar(dto: ContaFinanceiraRequest): Promise<ContaFinanceiraDTO> {
  return apiUnwrap<ContaFinanceiraDTO>(api.post("/contas", dto));
}
