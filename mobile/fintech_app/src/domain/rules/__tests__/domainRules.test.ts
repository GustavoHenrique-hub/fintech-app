import type { Banco, Categoria, ContaFinanceiraDTO, Transacao } from "../../entities";
import {
  calcularConfiancaMediaIa,
  calcularMesesNecessarios,
  calcularProgressoMeta,
  calcularSaldoLivre,
  calcularValorProximoDeposito,
  classificarForcaSenha,
  classificarStatusCaixinha,
  construirDistribuicaoCategorias,
  construirSerieEvolucaoSaldo,
  construirSerieReceitasGastos,
  contaNosTotais,
  enriquecerContasComBancos,
  filtrarTransacoes,
  podeEstornarTransacao,
  validarUploadExtrato,
} from "../index";

describe("domain/rules/saldoRules", () => {
  it("enriquece contas ativas com nome e cor do banco e ignora removidas", () => {
    const bancos: Banco[] = [{ id: 1, code: "BCO001", nome: "Nubank", corHex: "#8A05BE" }];
    const contas: ContaFinanceiraDTO[] = [
      {
        id: 10,
        code: "CTA010",
        usuarioId: 1,
        tipo: "corrente",
        bancoId: 1,
        bancoCode: "BCO001",
        saldoInicial: 100,
        saldoAtual: 500,
        saldoEconomias: 200,
        padrao: true,
        ativa: true,
        indDelete: "N",
      },
      {
        id: 11,
        code: "CTA011",
        usuarioId: 1,
        tipo: "corrente",
        bancoId: 1,
        bancoCode: "BCO001",
        saldoInicial: 0,
        saldoAtual: 0,
        saldoEconomias: 0,
        padrao: false,
        ativa: false,
        indDelete: "S",
      },
    ];

    const result = enriquecerContasComBancos(contas, bancos);
    expect(result).toHaveLength(1);
    expect(result[0]?.banco).toBe("Nubank");
    expect(result[0]?.corHex).toBe("#8A05BE");
  });

  it("calcula saldo livre descontando o reservado restante", () => {
    expect(calcularSaldoLivre(2500, 1100)).toBe(1400);
    expect(calcularSaldoLivre(500, 900)).toBe(-400);
  });

  it("valida dados suficientes e monta evolucao real do saldo sem previa", () => {
    const mkTrx = (id: number, tipo: "GASTO" | "RECEITA", valor: number, dataTransacao: string): Transacao => ({
      id,
      code: `TRX${id}`,
      contaId: 1,
      contaCode: "CTA1",
      tipo,
      descricao: "Teste",
      valor,
      dataTransacao,
      origem: "manual",
      statusRevisao: "CONFIRMADA",
      vinculo: "NENHUM",
    });

    // Sem transacoes -> nao monta previa
    const vazio = construirSerieEvolucaoSaldo([], 5000);
    expect(vazio.suficiente).toBe(false);
    expect(vazio.pontos).toHaveLength(0);

    // Apenas 1 dia de movimentacao -> insuficiente
    const umDia = construirSerieEvolucaoSaldo(
      [mkTrx(1, "GASTO", 100, "2026-12-10"), mkTrx(2, "GASTO", 50, "2026-12-10")],
      4850,
    );
    expect(umDia.suficiente).toBe(false);
    expect(umDia.diasDistintos).toBe(1);

    // 2+ dias distintos -> reconstroi saldos reais de tras para frente
    const real = construirSerieEvolucaoSaldo(
      [
        mkTrx(1, "RECEITA", 500, "2026-12-10"),
        mkTrx(2, "GASTO", 200, "2026-12-12"),
        mkTrx(3, "GASTO", 100, "2026-12-16"),
      ],
      4700,
      { hojeIso: "2026-12-16" },
    );
    expect(real.suficiente).toBe(true);
    expect(real.pontos).toEqual([
      { label: "10/12", value: 5000 },
      { label: "12/12", value: 4800 },
      { label: "Hoje", value: 4700 },
    ]);
  });
});

describe("domain/rules/metaRules", () => {
  it("calcula progresso, meses restantes e limita proximo deposito ao faltante", () => {
    expect(calcularProgressoMeta({ valorGuardado: 3000, valorAlvo: 6000 })).toBe(50);
    expect(
      calcularMesesNecessarios({ valorGuardado: 4800, valorAlvo: 6000, valorMensal: 500 }),
    ).toBe(3);
    expect(
      calcularValorProximoDeposito({ valorGuardado: 5800, valorAlvo: 6000, valorMensal: 500 }),
    ).toBe(200);
  });
});

describe("domain/rules/caixinhaRules", () => {
  it("classifica status da caixinha em 4 faixas", () => {
    expect(classificarStatusCaixinha(200, 1000)).toBe("DENTRO_DO_LIMITE");
    expect(classificarStatusCaixinha(850, 1000)).toBe("PROXIMO_DO_LIMITE");
    expect(classificarStatusCaixinha(1000, 1000)).toBe("LIMITE_ALCANCADO");
    expect(classificarStatusCaixinha(1200, 1000)).toBe("ESTOURADA");
  });
});

describe("domain/rules/transacaoRules", () => {
  const baseTrx: Transacao = {
    id: 1,
    code: "TRX001",
    contaId: 1,
    contaCode: "CTA001",
    tipo: "GASTO",
    descricao: "Mercado",
    estabelecimento: "Pão de Açúcar",
    valor: 200,
    dataTransacao: "2026-12-09",
    categoriaId: 3,
    origem: "pdf",
    statusRevisao: "CONFIRMADA",
    confiancaIa: 97,
    vinculo: "NENHUM",
  };

  it("exclui movimentos de meta e estornos dos totais e impede estornar meta", () => {
    expect(contaNosTotais(baseTrx)).toBe(true);
    expect(podeEstornarTransacao(baseTrx)).toBe(true);

    const metaTrx: Transacao = { ...baseTrx, id: 2, vinculo: "META_DEPOSITO" };
    expect(contaNosTotais(metaTrx)).toBe(false);
    expect(podeEstornarTransacao(metaTrx)).toBe(false);

    const estornada: Transacao = { ...baseTrx, id: 3, estornadoAt: "2026-12-09T12:00:00Z" };
    expect(contaNosTotais(estornada)).toBe(false);
    expect(podeEstornarTransacao(estornada)).toBe(false);
  });

  it("filtra por busca sem acento e calcula media de confianca da IA", () => {
    const res = filtrarTransacoes([baseTrx], { busca: "pao de acucar" });
    expect(res).toHaveLength(1);

    const ia = calcularConfiancaMediaIa([baseTrx, { ...baseTrx, id: 2, confiancaIa: 83 }]);
    expect(ia.media).toBe(90);
    expect(ia.autoConfirmadas).toBe(1);
  });
});

describe("domain/rules/senhaRules", () => {
  it("avalia forca de senha e valida extensao/tamanho de upload de extrato", () => {
    expect(classificarForcaSenha("1234").nivel).toBe("fraca");
    expect(classificarForcaSenha("FinSight2026!").nivel).toBe("forte");

    expect(
      validarUploadExtrato({
        uri: "file://x.pdf",
        name: "extrato.pdf",
        type: "application/pdf",
        size: 1024,
      }).valid,
    ).toBe(true);

    const invalidExt = validarUploadExtrato({
      uri: "file://x.exe",
      name: "malware.exe",
      type: "application/octet-stream",
      size: 1024,
    });
    expect(invalidExt.valid).toBe(false);

    const tooLarge = validarUploadExtrato({
      uri: "file://big.pdf",
      name: "big.pdf",
      type: "application/pdf",
      size: 11 * 1024 * 1024,
    });
    expect(tooLarge.valid).toBe(false);
  });
});

describe("domain/rules/analyticsRules", () => {
  const mkTrx = (
    id: number,
    tipo: "GASTO" | "RECEITA",
    valor: number,
    dataTransacao: string,
    categoriaId = 1,
  ): Transacao => ({
    id,
    code: `TRX${id}`,
    contaId: 1,
    contaCode: "CTA1",
    tipo,
    descricao: "Teste",
    valor,
    dataTransacao,
    categoriaId,
    origem: "manual",
    statusRevisao: "CONFIRMADA",
    vinculo: "NENHUM",
  });

  it("exige pelo menos 2 dias distintos confirmados no periodo igual ao Overview", () => {
    const intervalo = { inicio: "2026-12-01", fim: "2026-12-31" };

    const vazio = construirSerieReceitasGastos([], "mes", intervalo);
    expect(vazio.suficiente).toBe(false);
    expect(vazio.buckets).toHaveLength(0);
    expect(vazio.diasDistintos).toBe(0);

    const umDia = construirSerieReceitasGastos(
      [mkTrx(1, "RECEITA", 1000, "2026-12-05"), mkTrx(2, "GASTO", 200, "2026-12-05")],
      "mes",
      intervalo,
    );
    expect(umDia.suficiente).toBe(false);
    expect(umDia.diasDistintos).toBe(1);

    const suficiente = construirSerieReceitasGastos(
      [
        mkTrx(1, "RECEITA", 2000, "2026-12-05"),
        mkTrx(2, "GASTO", 450, "2026-12-12"),
        mkTrx(3, "GASTO", 300, "2026-12-20"),
      ],
      "mes",
      intervalo,
    );
    expect(suficiente.suficiente).toBe(true);
    expect(suficiente.diasDistintos).toBe(3);
    expect(suficiente.buckets).toHaveLength(4);
    expect(suficiente.buckets[0]?.receitas).toBe(2000);
    expect(suficiente.buckets[1]?.gastos).toBe(450);
    expect(suficiente.buckets[2]?.gastos).toBe(300);
  });

  it("consolida gastos por categoria com ticket medio e agrupa excedentes em Outras", () => {
    const catMap = new Map<number, Categoria>();
    for (let i = 1; i <= 7; i++) {
      catMap.set(i, {
        id: i,
        code: `CAT${i}`,
        nome: `Cat ${i}`,
        tipo: "GASTO",
        corHex: "#5B3CD7",
        padrao: true,
      });
    }

    const lista = [
      mkTrx(1, "GASTO", 400, "2026-12-01", 1),
      mkTrx(2, "GASTO", 200, "2026-12-02", 1),
      mkTrx(3, "GASTO", 300, "2026-12-03", 2),
      mkTrx(4, "GASTO", 250, "2026-12-04", 3),
      mkTrx(5, "GASTO", 200, "2026-12-05", 4),
      mkTrx(6, "GASTO", 150, "2026-12-06", 5),
      mkTrx(7, "GASTO", 100, "2026-12-07", 6),
      mkTrx(8, "GASTO", 50, "2026-12-08", 7),
    ];

    const slices = construirDistribuicaoCategorias(lista, catMap);
    expect(slices).toHaveLength(6);
    expect(slices[0]?.label).toBe("Cat 1");
    expect(slices[0]?.value).toBe(600);
    expect(slices[0]?.quantidade).toBe(2);
    expect(slices[0]?.ticketMedio).toBe(300);
    expect(slices[5]?.label).toBe("Outras (2)");
    expect(slices[5]?.value).toBe(150);
  });
});
