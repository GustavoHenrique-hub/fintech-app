// /metas — metas de economia.
//
// Backend: MetaController. O dono é sempre o usuário da sessão.
// As rotas que movem dinheiro aceitam Idempotency-Key: repetir o mesmo pedido
// (duplo clique, retry) devolve o mesmo resultado em vez de mover de novo.
import { api, apiUnwrap } from "../api";
import type { DetalheMeta, Meta, MetaRequest, MovimentoMeta } from "@/types/api";
import { IDEMPOTENCY_HEADER, novaChaveIdempotencia } from "../transacao/NewTransacao";

const comChave = (chave?: string) => ({ headers: { [IDEMPOTENCY_HEADER]: chave ?? novaChaveIdempotencia() } });

export function listar(incluirEncerradas = false): Promise<Meta[]> {
  return apiUnwrap<Meta[]>(api.get("/metas", { params: { incluirEncerradas } }));
}

export function detalhar(id: number, code: string): Promise<DetalheMeta> {
  return apiUnwrap<DetalheMeta>(api.get(`/metas/${id}/${code}`));
}

export function criar(dto: MetaRequest): Promise<Meta> {
  return apiUnwrap<Meta>(api.post("/metas", dto));
}

export function atualizar(id: number, code: string, dto: MetaRequest): Promise<Meta> {
  return apiUnwrap<Meta>(api.put(`/metas/${id}/${code}`, dto));
}

/** O check do mês: move o valor mensal da conta para a meta. Uma vez por mês. */
export function depositarMes(id: number, code: string, chave?: string): Promise<MovimentoMeta> {
  return apiUnwrap<MovimentoMeta>(api.post(`/metas/${id}/${code}/deposito-mes`, null, comChave(chave)));
}

export function aportar(id: number, code: string, valor: number, chave?: string): Promise<MovimentoMeta> {
  return apiUnwrap<MovimentoMeta>(api.post(`/metas/${id}/${code}/aportes`, { valor }, comChave(chave)));
}

export function resgatar(
  id: number, code: string, valor: number, justificativa: string, chave?: string,
): Promise<MovimentoMeta> {
  return apiUnwrap<MovimentoMeta>(
    api.post(`/metas/${id}/${code}/resgates`, { valor, justificativa }, comChave(chave)),
  );
}

/** Revoga o depósito de um mês: o dinheiro volta para a conta de onde saiu. */
export function revogar(
  id: number, code: string, movimentoId: number, movimentoCode: string, justificativa: string,
  contaDestino?: { id: number; code: string } | null, chave?: string,
): Promise<MovimentoMeta> {
  return apiUnwrap<MovimentoMeta>(api.post(
    `/metas/${id}/${code}/movimentos/${movimentoId}/${movimentoCode}/revogar`,
    { justificativa, contaDestinoId: contaDestino?.id ?? null, contaDestinoCode: contaDestino?.code ?? null },
    comChave(chave),
  ));
}

export function pausar(id: number, code: string): Promise<Meta> {
  return apiUnwrap<Meta>(api.post(`/metas/${id}/${code}/pausar`));
}

export function retomar(id: number, code: string): Promise<Meta> {
  return apiUnwrap<Meta>(api.post(`/metas/${id}/${code}/retomar`));
}

/** Devolve todo o guardado para a conta da meta (ou a escolhida) e encerra. */
export function encerrar(id: number, code: string, contaDestino?: { id: number; code: string } | null): Promise<Meta> {
  return apiUnwrap<Meta>(api.post(`/metas/${id}/${code}/encerrar`, {
    contaDestinoId: contaDestino?.id ?? null, contaDestinoCode: contaDestino?.code ?? null,
  }));
}
