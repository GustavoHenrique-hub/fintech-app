// GET endpoints do recurso /motivos-cancelamento (read-only).
//
// Backend: MotivoCancelamentoController. Response: MotivoCancelamentoResponseDTO.
import { api, apiUnwrap } from "../api";
import type { MotivoCancelamento } from "@/types/api";

/** Lista todos os motivos de cancelamento ativos. */
export function listar(): Promise<MotivoCancelamento[]> {
  return apiUnwrap<MotivoCancelamento[]>(api.get("/motivos-cancelamento"));
}

/** Busca um motivo pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<MotivoCancelamento> {
  return apiUnwrap<MotivoCancelamento>(api.get(`/motivos-cancelamento/${id}/${code}`));
}
