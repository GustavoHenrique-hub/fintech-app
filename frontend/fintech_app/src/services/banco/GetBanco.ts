// GET endpoints do recurso /bancos.
//
// Backend: BancoController. Response: BancoResponseDTO.
import { api, apiUnwrap } from "../api";
import type { Banco } from "@/types/api";

/** Lista todos os bancos cadastrados no catálogo. */
export function listar(): Promise<Banco[]> {
  return apiUnwrap<Banco[]>(api.get("/bancos"));
}

/** Busca um banco pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<Banco> {
  return apiUnwrap<Banco>(api.get(`/bancos/${id}/${code}`));
}
