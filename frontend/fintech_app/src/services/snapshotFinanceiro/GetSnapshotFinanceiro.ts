// GET endpoints do recurso /snapshots.
//
// Backend: SnapshotFinanceiroController. Response: SnapshotFinanceiroResponseDTO.
import { api, apiUnwrap } from "../api";
import type { SnapshotFinanceiro } from "@/types/api";

/** Lista todos os snapshots mensais de um usuário (todas as contas). */
export function listarPorUsuario(usuarioId: number): Promise<SnapshotFinanceiro[]> {
  return apiUnwrap<SnapshotFinanceiro[]>(api.get(`/snapshots/usuario/${usuarioId}`));
}

/**
 * Busca o snapshot de um mês/ano específico. `contaId` é opcional —
 * se omitido, retorna o snapshot consolidado de todas as contas.
 *
 * @param {number}  usuarioId
 * @param {number}  ano        short (ex.: 2026)
 * @param {number}  mes        short (1-12)
 * @param {number} [contaId]   opcional
 */
export function buscarPorMes(usuarioId: number, ano: number, mes: number, contaId?: number | null): Promise<SnapshotFinanceiro> {
  const params: { ano: number; mes: number; contaId?: number } = { ano, mes };
  if (contaId !== undefined && contaId !== null) params.contaId = contaId;
  return apiUnwrap<SnapshotFinanceiro>(api.get(`/snapshots/usuario/${usuarioId}/mes`, { params }));
}
