import { afterEach, describe, expect, it } from "vitest";
import {
  capturarOrigemChamada,
  criarTraceApi,
  definirTelaAtual,
  instalarRastreadorDeCliques,
  montarOrigemCliente,
  obterCliqueRecente,
  registrarClique,
  resetarEstadoLogger,
  sanitizarObjeto,
} from "@/lib/logger";

describe("logger e rastreador de origem web", () => {
  afterEach(() => {
    resetarEstadoLogger();
    document.body.innerHTML = "";
  });

  it("extrai arquivo, linha e funcao ignorando logger.ts e api.ts", () => {
    const stackFake = [
      "Error",
      "    at capturarOrigemChamada (http://localhost:3000/src/lib/logger.ts:150:22)",
      "    at anexarTrace (http://localhost:3000/src/services/api.ts:34:18)",
      "    at listarPorConta (http://localhost:3000/src/services/transacao/GetTransacao.ts:15:28)",
      "    at TransactionsScreen (http://localhost:3000/src/components/finsight/screens/TransactionsScreen.tsx:92:12)",
    ].join("\n");

    expect(capturarOrigemChamada(stackFake)).toBe(
      "GetTransacao.ts:15 (listarPorConta) <- TransactionsScreen.tsx:92 (TransactionsScreen)",
    );
  });

  it("monta X-Client-Origin correlacionando tela, clique recente e chamada", () => {
    definirTelaAtual("payments");
    const clique = registrarClique("Filtrar", "TransactionsScreen");
    const origem = montarOrigemCliente("payments", clique, "GetTransacao.ts:15 (listarPorConta)");

    expect(origem).toBe("web:payments | click:Filtrar (TransactionsScreen) | GetTransacao.ts:15 (listarPorConta)");

    const trace = criarTraceApi("GetTransacao.ts:15 (listarPorConta)");
    expect(trace.reqId.startsWith("w-")).toBe(true);
    expect(trace.tela).toBe("payments");
    expect(trace.clique?.alvo).toBe("Filtrar");
  });

  it("captura cliques automaticamente via listener global no documento", () => {
    definirTelaAtual("home");
    const remover = instalarRastreadorDeCliques();

    const btn = document.createElement("button");
    btn.setAttribute("data-track", "Abrir caixinhas");
    btn.textContent = "Texto interno";
    document.body.appendChild(btn);

    btn.click();
    remover();

    const clique = obterCliqueRecente();
    expect(clique?.alvo).toBe("Abrir caixinhas");
    expect(clique?.tela).toBe("home");
  });

  it("redige campos sensiveis ao sanitizar objetos", () => {
    const limpo = sanitizarObjeto({
      email: "user@example.com",
      senha: "123",
      token: "abc",
      nested: { cpf: "000.000.000-00", ok: true },
    });

    expect(limpo).toEqual({
      email: "user@example.com",
      senha: "[REDACTED]",
      token: "[REDACTED]",
      nested: { cpf: "[REDACTED]", ok: true },
    });
  });
});
