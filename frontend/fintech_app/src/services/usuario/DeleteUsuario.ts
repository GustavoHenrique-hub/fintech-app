// DELETE /usuarios/me — exclui e anonimiza a conta do usuário autenticado
// mediante confirmação da senha atual.
import { api, apiUnwrap } from "../api";

export function excluirConta(senhaAtual: string): Promise<void> {
  return apiUnwrap<void>(
    api.delete("/usuarios/me", { data: { senhaAtual }, skipAuthLogout: true }),
  );
}
