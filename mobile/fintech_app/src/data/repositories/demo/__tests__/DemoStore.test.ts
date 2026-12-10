import { DemoStore } from "../DemoStore";
import { createDemoSeed } from "../demoSeed";

describe("data/repositories/demo/DemoStore", () => {
  it("atualiza saldo ao criar transacao e respeita Idempotency-Key contra duplicidade", async () => {
    const store = new DemoStore({ persistToStorage: false, initialSeed: createDemoSeed() });
    const contasAntes = await store.listarContas();
    const saldoInicial = contasAntes[0]!.saldoAtual;

    const input = {
      contaId: 1,
      contaCode: "CTA001",
      valor: 100,
      categoriaId: 3, // GASTO (Mercado)
      categoriaCode: "CAT003",
      dataTransacao: "2026-12-09",
      descricao: "Teste mercado",
      origem: "manual" as const,
    };

    const t1 = await store.criarTransacao(input, "idem-key-12345678");
    const t2 = await store.criarTransacao(input, "idem-key-12345678");

    expect(t1.id).toBe(t2.id);
    const contasDepois = await store.listarContas();
    expect(contasDepois[0]!.saldoAtual).toBe(Number((saldoInicial - 100).toFixed(2)));
  });

  it("estorna transacao devolvendo o saldo para a conta", async () => {
    const store = new DemoStore({ persistToStorage: false, initialSeed: createDemoSeed() });
    const saldoAntes = (await store.listarContas())[0]!.saldoAtual;

    await store.estornarTransacao(103); // gasto de 384.90
    const saldoDepois = (await store.listarContas())[0]!.saldoAtual;
    expect(saldoDepois).toBe(Number((saldoAntes + 384.9).toFixed(2)));
  });

  it("marca check mensal de meta com idempotencia e move saldo disponivel para economias", async () => {
    const store = new DemoStore({ persistToStorage: false, initialSeed: createDemoSeed() });
    const contaAntes = (await store.listarContas())[0]!;

    const m1 = await store.depositarMesMeta(2, "meta-check-0001"); // Viagem Internacional (500)
    const m2 = await store.depositarMesMeta(2, "meta-check-0001");
    expect(m1.id).toBe(m2.id);

    const contaDepois = (await store.listarContas())[0]!;
    expect(contaDepois.saldoAtual).toBe(Number((contaAntes.saldoAtual - 500).toFixed(2)));
    expect(contaDepois.saldoEconomias).toBe(Number((contaAntes.saldoEconomias + 500).toFixed(2)));

    const metas = await store.listarMetas();
    const viagem = metas.find((m) => m.id === 2)!;
    expect(viagem.estadoMesAtual).toBe("DEPOSITADO");
    expect(viagem.valorGuardado).toBe(4000);
  });

  it("bloqueia debito automatico em caixinha de categoria variavel (RN-CX-01)", async () => {
    const store = new DemoStore({ persistToStorage: false, initialSeed: createDemoSeed() });
    await expect(
      store.criarCaixinha({
        contaId: 1,
        contaCode: "CTA001",
        categoriaId: 3, // Mercado -> VARIAVEL
        categoriaCode: "CAT003",
        valorPlanejado: 500,
        mesReferencia: 12,
        anoReferencia: 2026,
        debitoAutomatico: true,
        diaDebito: 10,
      }),
    ).rejects.toThrow("gasto fixo");
  });

  it("aprova itens pendentes em lote e conclui o extrato", async () => {
    const store = new DemoStore({ persistToStorage: false, initialSeed: createDemoSeed() });
    const trxsExt1 = await store.listarTransacoes({ extratoId: 1 });
    const pendentes = trxsExt1.filter((t) => t.statusRevisao !== "CONFIRMADA");
    expect(pendentes.length).toBeGreaterThan(0);

    const res = await store.revisarLote(pendentes.map((t) => ({ id: t.id, code: t.code })));
    expect(res.falhas).toHaveLength(0);
    expect(res.revisadas).toHaveLength(pendentes.length);

    const extratos = await store.listarExtratos();
    expect(extratos.find((e) => e.id === 1)?.status).toBe("concluido");
  });
});
