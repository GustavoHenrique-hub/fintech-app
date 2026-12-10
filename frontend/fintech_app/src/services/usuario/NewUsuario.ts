// POST /usuarios — cadastra novo usuário.
//
// Backend: UsuarioController#criar.
// Request: UsuarioRequestDTO  Response: UsuarioResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { Usuario, UsuarioRequest } from "@/types/api";

/**
 * @param {object} dto UsuarioRequestDTO
 *   { nome, cpf?, email, senha, telefone?, dataNascimento? }
 */
export function criar(dto: UsuarioRequest): Promise<Usuario> {
  return apiUnwrap<Usuario>(api.post("/usuarios", dto));
}
