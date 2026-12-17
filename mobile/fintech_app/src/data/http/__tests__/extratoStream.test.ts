import { drainSseBuffer, parseSseBlock, type ExtratoStreamEvent } from "../sseParser";

describe("data/http/extratoStream", () => {
  it("interpreta bloco SSE de extrato_atualizado corretamente", () => {
    const block = [
      "event: extrato_atualizado",
      'data: {"tipo":"extrato_atualizado","origem":"telegram","extrato":{"id":42,"code":"EXT042","usuarioId":7,"contaId":3,"status":"extraindo","totalLancamentos":0,"lancamentosConfirmados":0,"lancamentosPendentes":0,"criadoEm":"2026-12-16T22:00:00Z"}}',
    ].join("\n");

    const parsed = parseSseBlock(block);
    expect(parsed).not.toBeNull();
    expect(parsed?.tipo).toBe("extrato_atualizado");
    expect(parsed?.origem).toBe("telegram");
    expect(parsed?.extrato.id).toBe(42);
    expect(parsed?.extrato.status).toBe("extraindo");
  });

  it("ignora keepalives e eventos de handshake e preserva fragmentos incompletos no buffer", () => {
    const recebidos: ExtratoStreamEvent[] = [];
    const chunk1 =
      ": ping\n\n" +
      'event: conectado\ndata: {"conectado":true}\n\n' +
      "event: extrato_atualizado\n" +
      'data: {"tipo":"extrato_atualizado","origem":"whatsapp","extrato":{"id":99,"code":"EXT099","usuarioId":1,"contaId":2,"status":"classifi';

    const resto1 = drainSseBuffer(chunk1, (e) => recebidos.push(e));
    expect(recebidos).toHaveLength(0);
    expect(resto1).toContain("event: extrato_atualizado");

    const chunk2 =
      'cando","totalLancamentos":0,"lancamentosConfirmados":0,"lancamentosPendentes":0,"criadoEm":"2026-12-16T22:10:00Z"}}\n\n';
    const resto2 = drainSseBuffer(resto1 + chunk2, (e) => recebidos.push(e));

    expect(resto2).toBe("");
    expect(recebidos).toHaveLength(1);
    expect(recebidos[0]?.extrato.id).toBe(99);
    expect(recebidos[0]?.extrato.status).toBe("classificando");
  });
});
