import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { criar, IDEMPOTENCY_HEADER, novaChaveIdempotencia } from "@/services/transacao/NewTransacao";
import type { TransacaoRequest } from "@/types/api";

const dto = { usuarioId: 1, contaId: 2, valor: 10, dataTransacao: "2026-01-01" } as unknown as TransacaoRequest;

describe("criar transação com Idempotency-Key", () => {
  afterEach(() => vi.restoreAllMocks());

  it("envia uma chave em formato aceito pelo backend", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { id: 1 } });

    await criar(dto);

    const config = post.mock.calls[0][2] as { headers: Record<string, string> };
    expect(config.headers[IDEMPOTENCY_HEADER]).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
  });

  it("gera chaves diferentes para lançamentos diferentes", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { id: 1 } });

    await criar(dto);
    await criar(dto);

    const chave = (i: number) => (post.mock.calls[i][2] as { headers: Record<string, string> }).headers[IDEMPOTENCY_HEADER];
    expect(chave(0)).not.toBe(chave(1));
  });

  it("ignora um 2º argumento que não é string (contexto do React Query)", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { id: 1 } });

    await criar(dto, { client: {}, meta: undefined });

    const config = post.mock.calls[0][2] as { headers: Record<string, string> };
    expect(config.headers[IDEMPOTENCY_HEADER]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("reaproveita a chave informada num reenvio", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { id: 1 } });
    const chave = novaChaveIdempotencia();

    await criar(dto, chave);
    await criar(dto, chave);

    expect(post.mock.calls.map((c) => (c[2] as { headers: Record<string, string> }).headers[IDEMPOTENCY_HEADER]))
      .toEqual([chave, chave]);
  });
});
