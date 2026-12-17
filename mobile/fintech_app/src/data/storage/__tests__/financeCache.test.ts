import { formatUltimaAtualizacao } from "../../../core/utils/date";
import {
  clearFinanceCache,
  getMemoryTransacoesCache,
  saveTransacoesCache,
} from "../financeCacheStorage";
import type { Transacao } from "../../../domain/entities";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  getAllKeys: jest.fn().mockResolvedValue([]),
  multiRemove: jest.fn().mockResolvedValue(undefined),
}));

describe("cache de sessao e barra de ultima atualizacao", () => {
  afterEach(async () => {
    await clearFinanceCache();
  });

  it("salva e limpa transacoes em memoria por usuario", async () => {
    const mockTrx = [
      {
        id: 1,
        code: "TRX001",
        contaId: 10,
        contaCode: "CTA10",
        valor: 50,
        tipo: "GASTO",
        dataTransacao: "2026-12-16",
        origem: "manual",
        statusRevisao: "CONFIRMADA",
      },
    ] as Transacao[];

    const saved = await saveTransacoesCache(42, mockTrx);
    expect(saved.data).toHaveLength(1);
    expect(getMemoryTransacoesCache(42)?.data[0]?.id).toBe(1);

    await clearFinanceCache();
    expect(getMemoryTransacoesCache(42)).toBeNull();
  });

  it("formata horario da ultima atualizacao estilo PicPay (hoje, ontem e data anterior)", () => {
    const agora = new Date(2026, 11, 16, 15, 30, 0);
    const hoje = new Date(2026, 11, 16, 15, 12, 0).getTime();
    const ontem = new Date(2026, 11, 15, 9, 5, 0).getTime();
    const antes = new Date(2026, 11, 10, 18, 40, 0).getTime();

    expect(formatUltimaAtualizacao(hoje, agora)).toBe("Atualizado hoje às 15h12");
    expect(formatUltimaAtualizacao(ontem, agora)).toBe("Atualizado ontem às 09h05");
    expect(formatUltimaAtualizacao(antes, agora)).toBe("Atualizado em 10/12 às 18h40");
    expect(formatUltimaAtualizacao(0, agora)).toBe("Toque para atualizar");
  });
});
