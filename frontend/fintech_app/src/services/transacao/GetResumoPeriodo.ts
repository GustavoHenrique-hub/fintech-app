// GET /transacoes/resumo-periodo — soma receitas/gastos de uma conta num intervalo de datas.
//
// Backend: TransacaoController#resumoPeriodo. Response: ResumoPeriodoResponseDTO.
import { api, apiUnwrap } from "../api";
import type { DataISO, ResumoPeriodo } from "@/types/api";

/**
 * @param {number} usuarioId
 * @param {string} usuarioCode
 * @param {number} contaId
 * @param {string} contaCode
 * @param {string} inicio  "yyyy-MM-dd"
 * @param {string} fim     "yyyy-MM-dd"
 */
export function buscarResumoPeriodo(usuarioId: number, usuarioCode: string, contaId: number, contaCode: string, inicio: DataISO, fim: DataISO): Promise<ResumoPeriodo> {
  return apiUnwrap<ResumoPeriodo>(api.get("/transacoes/resumo-periodo", {
    params: { usuarioId, usuarioCode, contaId, contaCode, inicio, fim },
  }));
}
