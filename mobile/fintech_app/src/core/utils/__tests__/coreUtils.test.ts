import { contraste, corTextoSobre, misturarComPreto } from "../color";
import {
  formatBRL,
  formatBRLSigned,
  formatCurrencyInput,
  maskEmail,
  parseCurrencyDigits,
} from "../currency";
import { generateIdempotencyKey } from "../idempotency";

describe("core/utils/currency", () => {
  it("formata moeda BRL corretamente e respeita modo oculto", () => {
    expect(formatBRL(1234.56)).toContain("1.234,56");
    expect(formatBRL(340.5, { compact: true })).toContain("340,50");
    expect(formatBRL(8300, { compact: true })).toContain("8.300,00");
    expect(formatBRL(1234.56, { hidden: true })).toBe("R$ •••••");
    expect(formatBRLSigned(250, "RECEITA")).toContain("+");
    expect(formatBRLSigned(250, "GASTO")).toContain("-");
  });

  it("converte digitos mascarados em centavos para numero", () => {
    expect(parseCurrencyDigits("123456")).toBe(1234.56);
    expect(parseCurrencyDigits("R$ 0,99")).toBe(0.99);
    expect(parseCurrencyDigits("")).toBe(0);
    expect(formatCurrencyInput(1234.5)).toBe("1.234,50");
  });

  it("mascara e-mail preservando dominio", () => {
    expect(maskEmail("gustavo@finsight.app")).toBe("gu***@finsight.app");
  });
});

describe("core/utils/color (Palco WCAG)", () => {
  it("escolhe texto branco para bancos escuros e tinta escura para Banco do Brasil", () => {
    expect(corTextoSobre("#8A05BE")).toBe("#FFFFFF"); // Nubank
    expect(corTextoSobre("#5B3CD7")).toBe("#FFFFFF"); // FinSight
    expect(corTextoSobre("#F6C000")).toBe("#141418"); // Banco do Brasil
    expect(contraste("#5B3CD7", "#FFFFFF")).toBeGreaterThan(4.5);
  });

  it("escurece cor hex proporcionalmente", () => {
    expect(misturarComPreto("#FFFFFF", 0.5)).toBe("#808080");
    expect(misturarComPreto("#5B3CD7", 1)).toBe("#000000");
  });
});

describe("core/utils/idempotency", () => {
  it("gera chaves UUID v4 unicas compativeis com o backend Spring Boot", () => {
    const k1 = generateIdempotencyKey();
    const k2 = generateIdempotencyKey();
    expect(k1).not.toBe(k2);
    expect(k1).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
  });
});
