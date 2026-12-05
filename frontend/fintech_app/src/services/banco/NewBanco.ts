// POST /bancos — cadastra novo banco no catálogo.
//
// Backend: BancoController#criar.
// Request: BancoRequestDTO  Response: BancoResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { Banco, BancoRequest } from "@/types/api";

/** @param {object} dto BancoRequestDTO { nome, code, ... } */
export function criar(dto: BancoRequest): Promise<Banco> {
  return apiUnwrap<Banco>(api.post("/bancos", dto));
}
