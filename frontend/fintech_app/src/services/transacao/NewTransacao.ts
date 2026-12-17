// POST /transacoes — cria uma nova transação financeira.
//
// Backend: TransacaoController#criar.
// Request: TransacaoRequestDTO  Response: TransacaoResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { Transacao, TransacaoRequest } from "@/types/api";

/** Header lido pelo backend (IdempotenciaRequisicoes): a mesma chave nunca cria dois lançamentos. */
export const IDEMPOTENCY_HEADER = "Idempotency-Key";

/** Chave nova por intenção de lançamento (UUID v4: 36 caracteres de [0-9a-f-], formato aceito pelo backend). */
export function novaChaveIdempotencia(): string {
  return crypto.randomUUID();
}

/**
 * @param {object} dto  TransacaoRequestDTO
 *   { usuarioId, contaId, extratoId?, valor, dataTransacao, descricaoUsuario?,
 *     categoriaId, subcategoria?, estabelecimento?,
 *     origem: "manual"|"pdf"|"api", observacao? }
 *   A direção (receita/gasto) não é mais um campo próprio: é derivada da
 *   categoria no backend. `valor` deve ser positivo, exceto quando a
 *   categoria selecionada é do tipo "ambos" (ex.: "Outros"), caso em que o
 *   sinal decide a direção (negativo = gasto, positivo = receita).
 * @param chaveIdempotencia  Reaproveite a mesma chave ao repetir o envio do MESMO
 *   lançamento (ex.: retry após timeout) para o backend não lançar o valor duas vezes.
 */
export function criar(dto: TransacaoRequest, chaveIdempotencia?: unknown): Promise<Transacao> {
  // `unknown` de propósito: usado direto como `mutationFn`, o React Query v5 passa o
  // contexto da mutation como 2º argumento — qualquer coisa que não seja string vira chave nova.
  const chave = typeof chaveIdempotencia === "string" && chaveIdempotencia ? chaveIdempotencia : novaChaveIdempotencia();
  return apiUnwrap<Transacao>(api.post("/transacoes", dto, { headers: { [IDEMPOTENCY_HEADER]: chave } }));
}
