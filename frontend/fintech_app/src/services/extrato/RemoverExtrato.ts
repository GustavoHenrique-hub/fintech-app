// PATCH /extratos/{id}/{code}/remover — soft delete do extrato.
//
// Backend: ExtratoController#remover. Marca indDelete='S'; preserva
// transações já importadas para fins de auditoria.
import { api, apiUnwrap } from "../api";
import type { Extrato } from "@/types/api";

/**
 * @param {number} id    id numérico do extrato
 * @param {string} code  code (chave composta com id)
 */
export function remover(id: number, code: string): Promise<Extrato> {
  return apiUnwrap<Extrato>(api.patch(`/extratos/${id}/${code}/remover`));
}
