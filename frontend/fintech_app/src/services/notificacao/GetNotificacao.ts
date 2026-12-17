// GET endpoint do recurso /notificacoes.
//
// Backend: NotificacaoController. Response: NotificacaoResponseDTO[].
// Usa enum CanalNotificacao (PUSH | EMAIL | SMS).
import { api, apiUnwrap } from "../api";
import type { Notificacao } from "@/types/api";

/** Lista todas as notificações enviadas a um usuário. */
export function listarPorUsuario(usuarioId: number): Promise<Notificacao[]> {
  return apiUnwrap<Notificacao[]>(api.get(`/notificacoes/usuario/${usuarioId}`));
}
