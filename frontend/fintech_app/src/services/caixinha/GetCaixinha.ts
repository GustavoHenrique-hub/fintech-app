// GET /caixinhas
// GET /caixinhas/resumo?mes=&ano=[&contaId=&contaCode=]
//
// Backend: CaixinhaController#listar / CaixinhaController#resumo.
// O dono é sempre o usuário da sessão — nenhuma rota recebe usuarioId.
import { api, apiUnwrap } from "../api";
import type { Caixinha, ResumoCaixinhas } from "@/types/api";

/** Lista as caixinhas do usuário logado (por padrão só as ativas). */
export function listar(incluirInativas = false): Promise<Caixinha[]> {
  return apiUnwrap<Caixinha[]>(api.get("/caixinhas", { params: { incluirInativas } }));
}

/**
 * Resumo do mês: planejado × gasto × reserva por caixinha e o Saldo Livre.
 * Sem conta, considera todas as contas ativas; com conta, só ela e as caixinhas dela.
 */
export function buscarResumo(
  mes: number,
  ano: number,
  conta?: { id: number; code: string } | null,
): Promise<ResumoCaixinhas> {
  return apiUnwrap<ResumoCaixinhas>(api.get("/caixinhas/resumo", {
    params: { mes, ano, ...(conta ? { contaId: conta.id, contaCode: conta.code } : {}) },
  }));
}
