// GET endpoints do recurso /usuarios.
//
// Backend: UsuarioController (módulo legado — IDs numéricos Long).
// Response: UsuarioResponseDTO.
import { api, apiUnwrap } from "../api";
import type { Usuario } from "@/types/api";

/** Lista todos os usuários do sistema. */
export function listar(): Promise<Usuario[]> {
  return apiUnwrap<Usuario[]>(api.get("/usuarios"));
}

/** Busca um usuário pelo id numérico. */
export function buscarPorId(id: number): Promise<Usuario> {
  return apiUnwrap<Usuario>(api.get(`/usuarios/${id}`));
}
