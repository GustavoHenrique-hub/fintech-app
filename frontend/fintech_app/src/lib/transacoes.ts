// Regras de leitura de TransacaoResponseDTO compartilhadas entre as telas.
import type { Categoria, TipoTransacao, Transacao } from "@/types/api";

/** Campos lidos por estas regras: aceita a Transacao inteira ou um lançamento parcial. */
type TransacaoLeitura = Partial<Pick<Transacao, "valor" | "tipo" | "statusRevisao" | "estornadoAt" | "indEstorno">> & {
  dataTransacao: string;
};

export interface OpcaoCategoria {
  id: number;
  label: string;
  parentId?: number | null;
}

/**
 * Valor com o sinal da direção: receita positiva, gasto negativo.
 * Na categoria genérica ("Outros", tipo AMBOS) o backend guarda gasto como valor
 * negativo — por isso sempre partimos do valor absoluto e aplicamos `tipo`.
 */
export function valorComSinal(t: Partial<Pick<Transacao, "valor" | "tipo">> | null | undefined): number {
  const abs = Math.abs(Number(t?.valor) || 0);
  return t?.tipo === "RECEITA" ? abs : -abs;
}

/** Valor absoluto (para somas de receitas ou de gastos). */
export function valorAbsoluto(t: Partial<Pick<Transacao, "valor">> | null | undefined): number {
  return Math.abs(Number(t?.valor) || 0);
}

/**
 * `true` quando a transação conta nos totais e no saldo: já revisada/confirmada e
 * não estornada. Pendentes de revisão só passam a valer ao serem confirmados —
 * a mesma regra do resumo por período no backend.
 */
export function contaNosTotais(t: TransacaoLeitura): boolean {
  return t?.statusRevisao !== "PENDENTE_REVISAO" && !t?.estornadoAt && t?.indEstorno !== "S";
}

/** `true` quando a linha é o lançamento de estorno (a reversão em si). */
export const ehEstorno = (t: Partial<Pick<Transacao, "indEstorno">> | null | undefined): boolean =>
  t?.indEstorno === "S";

/** `true` quando a linha é uma transação original que já foi estornada. */
export const foiEstornada = (t: Partial<Pick<Transacao, "estornadoAt" | "indEstorno">> | null | undefined): boolean =>
  !!t?.estornadoAt && t?.indEstorno !== "S";

/**
 * Valor exibido na lista: o estorno devolve o valor da original, então aparece
 * com o sinal invertido (estorno de um gasto = +R$, de uma receita = −R$).
 */
export function valorExibido(t: Partial<Pick<Transacao, "valor" | "tipo" | "indEstorno">> | null | undefined): number {
  const v = valorComSinal(t);
  return ehEstorno(t) ? -v : v;
}

/** Categorias compatíveis com o destino escolhido (as do tipo "ambos" servem para os dois). */
export function categoriasCompativeis(categorias: Categoria[], destino: string | null | undefined): OpcaoCategoria[] {
  const alvo = (destino ?? "").toLowerCase();
  return categorias
    .filter((c) => !c.sistema && [alvo, "ambos"].includes((c.tipo ?? "").toLowerCase()))
    .map((c) => ({ id: c.id, label: c.nome, parentId: c.parentId }));
}

/** Destino inicial de um lançamento na revisão: a direção que veio da extração. */
export const destinoSugerido = (t: Partial<Pick<Transacao, "tipo">> | null | undefined): TipoTransacao =>
  t?.tipo === "RECEITA" ? "RECEITA" : "GASTO";
