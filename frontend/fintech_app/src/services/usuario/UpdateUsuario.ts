// PATCH /usuarios/{id} — atualizar dados de contato do usuário.
//
// Backend: UsuarioController#atualizar. CPF nunca é aceito aqui — é dado
// sensível e só pode ser alterado via ofício, diretamente no banco de dados.
import { api, apiUnwrap } from "../api";
import type { AlterarSenhaRequest, AtualizarUsuarioRequest, Usuario } from "@/types/api";

/**
 * @param {number} id   id numérico do usuário
 * @param {{email?: string, telefone?: string}} dto  campos a atualizar
 */
export function atualizar(id: number, dto: AtualizarUsuarioRequest): Promise<Usuario> {
  return apiUnwrap<Usuario>(api.patch(`/usuarios/${id}`, dto));
}

/**
 * PATCH /usuarios/{id}/senha — altera a senha mediante confirmação da atual.
 * @param {number} id
 * @param {{senhaAtual: string, novaSenha: string}} dto
 */
export function alterarSenha(id: number, dto: AlterarSenhaRequest): Promise<void> {
  return apiUnwrap<void>(api.patch(`/usuarios/${id}/senha`, dto, { skipAuthLogout: true }));
}
