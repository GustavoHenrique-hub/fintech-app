// GET endpoints do recurso /transacoes.
//
// Backend: TransacaoController (adapters/in/web/transacao).
// Todos retornam TransacaoResponseDTO ou array dele.
import { api, apiUnwrap } from "../api";
import type { Transacao } from "@/types/api";

/** Lista todas as transações de um usuário (todas as contas). */
export function listarPorUsuario(usuarioId: number): Promise<Transacao[]> {
  return apiUnwrap<Transacao[]>(api.get(`/transacoes/usuario/${usuarioId}`));
}

/** Lista transações vinculadas a uma conta específica. */
export function listarPorConta(contaId: number): Promise<Transacao[]> {
  return apiUnwrap<Transacao[]>(api.get(`/transacoes/conta/${contaId}`));
}

/** Lista os lançamentos criados a partir de um extrato importado. */
export function listarPorExtrato(extratoId: number): Promise<Transacao[]> {
  return apiUnwrap<Transacao[]>(api.get(`/transacoes/extrato/${extratoId}`));
}

/** Busca uma transação pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<Transacao> {
  return apiUnwrap<Transacao>(api.get(`/transacoes/${id}/${code}`));
}
