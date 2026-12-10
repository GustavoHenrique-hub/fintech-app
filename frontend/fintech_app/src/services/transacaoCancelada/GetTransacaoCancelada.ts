// GET endpoint do recurso /transacoes-canceladas.
//
// Backend: TransacaoCanceladaController. Response: TransacaoCanceladaResponseDTO[].
import { api, apiUnwrap } from "../api";
import type { TransacaoCancelada } from "@/types/api";

/** Lista cancelamentos de transações de um usuário. */
export function listarPorUsuario(usuarioId: number): Promise<TransacaoCancelada[]> {
  return apiUnwrap<TransacaoCancelada[]>(api.get(`/transacoes-canceladas/usuario/${usuarioId}`));
}
