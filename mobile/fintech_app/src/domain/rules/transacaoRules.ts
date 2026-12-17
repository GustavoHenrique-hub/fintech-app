import type { FiltroTransacoes, Transacao } from "../entities";

export function ehEstorno(t: Pick<Transacao, "indEstorno" | "transacaoEstornadaId">): boolean {
  return t.indEstorno === "S" || Boolean(t.transacaoEstornadaId);
}

export function foiEstornada(t: Pick<Transacao, "estornadoAt">): boolean {
  return Boolean(t.estornadoAt);
}

export function ehMovimentoDeMeta(t: Pick<Transacao, "vinculo">): boolean {
  return t.vinculo === "META_DEPOSITO" || t.vinculo === "META_RETIRADA";
}

export function valorAbsoluto(t: Pick<Transacao, "valor">): number {
  return Math.abs(Number.isFinite(t.valor) ? t.valor : 0);
}

/**
 * Regra RN-TRX-03 + confirmação: apenas transações confirmadas, não estornadas,
 * não estorno e que não sejam transferências internas de meta entram nos totais.
 */
export function contaNosTotais(t: Transacao): boolean {
  if (t.statusRevisao !== "CONFIRMADA") return false;
  if (ehEstorno(t) || foiEstornada(t)) return false;
  if (ehMovimentoDeMeta(t)) return false;
  return true;
}

export function podeEstornarTransacao(t: Transacao): boolean {
  if (t.statusRevisao !== "CONFIRMADA") return false;
  if (ehEstorno(t) || foiEstornada(t)) return false;
  if (ehMovimentoDeMeta(t)) return false;
  return true;
}

export function filtrarTransacoes(
  lista: Transacao[],
  filtro: FiltroTransacoes,
  mapaCategoriaNome?: Map<number, string>,
): Transacao[] {
  const buscaNorm = (filtro.busca ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  return lista.filter((t) => {
    if (filtro.contaId && t.contaId !== filtro.contaId) return false;

    if (filtro.aba === "RECEITA" && t.tipo !== "RECEITA") return false;
    if (filtro.aba === "GASTO" && t.tipo !== "GASTO") return false;
    if (
      filtro.aba === "PENDENTE_REVISAO" &&
      t.statusRevisao !== "PENDENTE_REVISAO" &&
      t.statusRevisao !== "EXTRAIDA" &&
      t.statusRevisao !== "CLASSIFICADA"
    ) {
      return false;
    }

    if (filtro.origemFiltro === "METAS" && !ehMovimentoDeMeta(t)) return false;
    if (filtro.origemFiltro === "CAIXINHAS_AUTO" && t.vinculo !== "CAIXINHA_DEBITO_AUTO") {
      return false;
    }
    if (
      filtro.origemFiltro === "DEMAIS" &&
      (ehMovimentoDeMeta(t) || t.vinculo === "CAIXINHA_DEBITO_AUTO")
    ) {
      return false;
    }

    if (filtro.somenteRecorrentes && !t.recorrente) return false;

    if (filtro.categoriaIds && filtro.categoriaIds.length > 0) {
      if (!t.categoriaId || !filtro.categoriaIds.includes(t.categoriaId)) return false;
    }

    if (buscaNorm) {
      const catNome = t.categoriaId ? (mapaCategoriaNome?.get(t.categoriaId) ?? "") : "";
      const haystack = `${t.estabelecimento ?? ""} ${t.descricao ?? ""} ${catNome} ${t.valor}`
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      if (!haystack.includes(buscaNorm)) return false;
    }

    return true;
  });
}

export function calcularConfiancaMediaIa(lista: Transacao[]): {
  media: number;
  totalClassificadas: number;
  autoConfirmadas: number;
} {
  const comIa = lista.filter((t) => typeof t.confiancaIa === "number" && t.confiancaIa > 0);
  if (comIa.length === 0) {
    return { media: 0, totalClassificadas: 0, autoConfirmadas: 0 };
  }
  const soma = comIa.reduce((acc, t) => acc + (t.confiancaIa ?? 0), 0);
  const autoConfirmadas = comIa.filter((t) => (t.confiancaIa ?? 0) >= 95).length;
  return {
    media: Math.round(soma / comIa.length),
    totalClassificadas: comIa.length,
    autoConfirmadas,
  };
}
