// GET endpoints do recurso /extratos.
//
// Backend: ExtratoController. Response: ExtratoResponseDTO.
import { api, apiUnwrap } from "../api";
import type { Extrato } from "@/types/api";

/** Lista os extratos importados por um usuário. */
export function listarPorUsuario(usuarioId: number): Promise<Extrato[]> {
  return apiUnwrap<Extrato[]>(api.get(`/extratos/usuario/${usuarioId}`));
}

/** Busca um extrato pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<Extrato> {
  return apiUnwrap<Extrato>(api.get(`/extratos/${id}/${code}`));
}
