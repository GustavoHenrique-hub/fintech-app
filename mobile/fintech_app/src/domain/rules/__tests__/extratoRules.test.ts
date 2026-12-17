import type { Categoria, Extrato } from "../../entities";
import {
  calcularResumoExtratos,
  categoriasCompativeisComDestino,
  destinoSugeridoTransacao,
  filtrarExtratos,
  getExtratoStatusMeta,
  ordenarExtratosRecentes,
  podeCancelarExtrato,
  podeReenviarExtrato,
} from "../extratoRules";

function makeExtrato(partial: Partial<Extrato> & Pick<Extrato, "id" | "status">): Extrato {
  return {
    code: `EXT00${partial.id}`,
    usuarioId: 1,
    contaId: 10,
    arquivoNome: `extrato-${partial.id}.pdf`,
    bancoDetectado: "Nubank",
    totalLancamentos: 0,
    lancamentosConfirmados: 0,
    lancamentosPendentes: 0,
    criadoEm: "2026-12-16T12:00:00Z",
    ...partial,
  };
}

describe("domain/rules/extratoRules", () => {
  it("mapeia etapas e progresso crescentes ao longo do pipeline de processamento", () => {
    const recebido = getExtratoStatusMeta("upload_recebido");
    const fila = getExtratoStatusMeta("na_fila");
    const extraindo = getExtratoStatusMeta("extraindo");
    const classificando = getExtratoStatusMeta("classificando");
    const pronto = getExtratoStatusMeta("pendente_revisao");

    expect(recebido.isProcessing).toBe(true);
    expect(fila.isProcessing).toBe(true);
    expect(extraindo.isProcessing).toBe(true);
    expect(classificando.isProcessing).toBe(true);
    expect(pronto.isProcessing).toBe(false);

    expect(recebido.stepIndex).toBeLessThan(fila.stepIndex);
    expect(fila.stepIndex).toBeLessThan(extraindo.stepIndex);
    expect(extraindo.stepIndex).toBeLessThan(classificando.stepIndex);
    expect(classificando.progress).toBeLessThan(pronto.progress);
    expect(pronto.progress).toBe(100);
  });

  it("define corretamente quando um extrato pode ser cancelado ou reenviado", () => {
    const processando = makeExtrato({ id: 1, status: "extraindo" });
    const erroSemItens = makeExtrato({ id: 2, status: "erro_timeout", totalLancamentos: 0 });
    const canceladoSemItens = makeExtrato({ id: 3, status: "cancelado", totalLancamentos: 0 });
    const erroComItens = makeExtrato({ id: 4, status: "erro_classificacao", totalLancamentos: 5 });
    const concluido = makeExtrato({ id: 5, status: "concluido", totalLancamentos: 10 });

    expect(podeCancelarExtrato(processando)).toBe(true);
    expect(podeCancelarExtrato(concluido)).toBe(false);

    expect(podeReenviarExtrato(erroSemItens)).toBe(true);
    expect(podeReenviarExtrato(canceladoSemItens)).toBe(true);
    expect(podeReenviarExtrato(erroComItens)).toBe(false);
    expect(podeReenviarExtrato(processando)).toBe(false);
  });

  it("calcula resumo de contadores e filtra extratos por estado", () => {
    const lista: Extrato[] = [
      makeExtrato({ id: 1, status: "na_fila" }),
      makeExtrato({ id: 2, status: "classificando" }),
      makeExtrato({
        id: 3,
        status: "pendente_revisao",
        totalLancamentos: 8,
        lancamentosPendentes: 6,
      }),
      makeExtrato({
        id: 4,
        status: "concluido",
        totalLancamentos: 12,
        lancamentosConfirmados: 12,
      }),
      makeExtrato({ id: 5, status: "erro_extracao" }),
    ];

    const resumo = calcularResumoExtratos(lista);
    expect(resumo).toEqual({
      total: 5,
      emProcessamento: 2,
      aguardandoRevisao: 1,
      concluidos: 1,
      comErro: 1,
      totalLancamentosPendentes: 6,
    });

    expect(filtrarExtratos(lista, "PROCESSANDO").map((e) => e.id)).toEqual([1, 2]);
    expect(filtrarExtratos(lista, "PENDENTES").map((e) => e.id)).toEqual([3]);
    expect(filtrarExtratos(lista, "CONCLUIDOS").map((e) => e.id)).toEqual([4]);
    expect(filtrarExtratos(lista, "ERROS").map((e) => e.id)).toEqual([5]);
  });

  it("ordena extratos do mais recente para o mais antigo", () => {
    const antigo = makeExtrato({ id: 1, status: "concluido", criadoEm: "2026-12-01T10:00:00Z" });
    const recente = makeExtrato({ id: 2, status: "na_fila", criadoEm: "2026-12-16T18:30:00Z" });
    expect(ordenarExtratosRecentes([antigo, recente]).map((e) => e.id)).toEqual([2, 1]);
  });

  it("filtra categorias compativeis com destino da revisao e sugere destino inicial", () => {
    const categorias: Categoria[] = [
      { id: 1, code: "CAT1", nome: "Mercado", tipo: "GASTO", padrao: true },
      { id: 2, code: "CAT2", nome: "Salário", tipo: "RECEITA", padrao: true },
      { id: 3, code: "CAT3", nome: "Outros", tipo: "AMBOS", padrao: true },
      { id: 4, code: "CAT4", nome: "Sistema", tipo: "GASTO", padrao: true, sistema: true },
    ];

    expect(categoriasCompativeisComDestino(categorias, "GASTO").map((c) => c.id)).toEqual([1, 3]);
    expect(categoriasCompativeisComDestino(categorias, "RECEITA").map((c) => c.id)).toEqual([2, 3]);
    expect(categoriasCompativeisComDestino(categorias, "ECONOMIA")).toEqual([]);

    expect(destinoSugeridoTransacao({ tipo: "RECEITA" })).toBe("RECEITA");
    expect(destinoSugeridoTransacao({ tipo: "GASTO" })).toBe("GASTO");
  });
});
