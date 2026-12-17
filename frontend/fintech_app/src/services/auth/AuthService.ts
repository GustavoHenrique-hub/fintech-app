import { api, apiUnwrap } from "../api";
import type { LoginRequest, LoginResponse } from "@/types/api";

/**
 * @param {{ email: string, senha: string }} dto
 * @returns {{ token: string, idUsuario: number, usuarioCode: string, expiraEm: string }}
 */
export function login(dto: LoginRequest): Promise<LoginResponse> {
  return apiUnwrap<LoginResponse>(api.post("/auth/login", dto));
}

/**
 * Invalida o token no servidor.
 * @param {string} token Bearer token atual
 */
export function logout(token: string) {
  return api.delete("/auth/logout", {
    headers: { Authorization: `Bearer ${token}` },
  });
}
