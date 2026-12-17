// POST   /caixinhas
// PUT    /caixinhas/{id}/{code}
// DELETE /caixinhas/{id}/{code}
//
// Backend: CaixinhaController#criar / #atualizar / #desativar.
// Request: CaixinhaRequestDTO  Response: CaixinhaResponseDTO (DELETE → 204, exclusão lógica).
import { api, apiUnwrap } from "../api";
import type { Caixinha, CaixinhaRequest } from "@/types/api";

export function criar(dto: CaixinhaRequest): Promise<Caixinha> {
  return apiUnwrap<Caixinha>(api.post("/caixinhas", dto));
}

/** Também reativa uma caixinha desativada (`ativa: true`). */
export function atualizar(id: number, code: string, dto: CaixinhaRequest): Promise<Caixinha> {
  return apiUnwrap<Caixinha>(api.put(`/caixinhas/${id}/${code}`, dto));
}

/** Desativa: some do resumo, mas o histórico fica no banco. */
export function excluir(id: number, code: string): Promise<void> {
  return apiUnwrap<void>(api.delete(`/caixinhas/${id}/${code}`));
}
