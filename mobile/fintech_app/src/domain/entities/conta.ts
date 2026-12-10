import type { DataHoraISO, DataISO, IndicadorSN } from "./common";

export type TipoConta = "corrente" | "poupanca" | "cartao" | "dinheiro" | "investimento";

export interface Banco {
  id: number;
  code: string;
  nome: string;
  descricao?: string | null;
  corHex?: string | null;
  icone?: string | null;
}

export interface ContaFinanceiraDTO {
  id: number;
  code: string;
  usuarioId: number;
  tipo: TipoConta;
  bancoId: number;
  bancoCode: string;
  saldoInicial: number;
  saldoAtual: number;
  saldoEconomias: number;
  padrao: boolean;
  ativa: boolean;
  indDelete?: IndicadorSN | null;
  criadoEm?: DataHoraISO | null;
  deletedAt?: DataHoraISO | null;
}

/**
 * Conta enriquecida com os dados visuais do banco correspondente (nome, corHex, icone).
 */
export interface ContaFinanceira extends ContaFinanceiraDTO {
  banco: string;
  nome: string;
  corHex: string;
  icone?: string | null;
}

export interface CriarContaInput {
  usuarioId: number;
  usuarioCode: string;
  tipo: TipoConta;
  bancoId: number;
  bancoCode: string;
  saldoInicial: number;
  padrao: boolean;
}

export type TipoMovimentacaoEconomia = "APORTE" | "RESGATE";

export interface MovimentacaoEconomia {
  id: number;
  code: string;
  contaId: number;
  contaCode: string;
  tipo: TipoMovimentacaoEconomia;
  valor: number;
  descricao?: string | null;
  dataMovimentacao: DataISO;
  criadoEm: DataHoraISO;
}

export interface MovimentarEconomiaInput {
  valor: number;
  descricao?: string;
}
