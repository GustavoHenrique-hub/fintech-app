// GET endpoints do recurso /contas.
//
// Backend: ContaFinanceiraController. Response: ContaFinanceiraResponseDTO.
// Usa enum TipoConta (corrente | poupanca | cartao | dinheiro | investimento).
import { api, apiUnwrap } from "../api";
import type { ContaFinanceiraDTO } from "@/types/api";

/** Lista todas as contas financeiras de um usuário. */
export function listarPorUsuario(usuarioId: number): Promise<ContaFinanceiraDTO[]> {
  return apiUnwrap<ContaFinanceiraDTO[]>(api.get(`/contas/usuario/${usuarioId}`));
}

/** Busca conta pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<ContaFinanceiraDTO> {
  return apiUnwrap<ContaFinanceiraDTO>(api.get(`/contas/${id}/${code}`));
}
