import { describe, expect, it } from "vitest";
import {
  STATUS_CAIXINHA, descreverMes, formatPercentual, larguraBarra, mesAtual, validarFormCaixinha,
  type FormCaixinha,
} from "@/lib/caixinhas";

const form = (extra: Partial<FormCaixinha> = {}): FormCaixinha => ({
  contaId: 1, categoriaId: 10, novaCategoria: "", criarCategoria: false, valorPlanejado: 600, ...extra,
});

describe("caixinhas", () => {
  describe("larguraBarra", () => {
    it("acompanha o percentual consumido", () => {
      expect(larguraBarra(33.33)).toBeCloseTo(33.33);
      expect(larguraBarra(100)).toBe(100);
    });

    it("estourada fica cheia, sem passar de 100", () => {
      expect(larguraBarra(108.33)).toBe(100);
    });

    it("zero, negativo ou ausente não desenha barra", () => {
      expect(larguraBarra(0)).toBe(0);
      expect(larguraBarra(-5)).toBe(0);
      expect(larguraBarra(undefined)).toBe(0);
      expect(larguraBarra(Number.NaN)).toBe(0);
    });
  });

  describe("formatPercentual", () => {
    it("arredonda para inteiro e mantém o que passou de 100", () => {
      expect(formatPercentual(33.33)).toBe("33%");
      expect(formatPercentual(108.5)).toBe("109%");
      expect(formatPercentual(null)).toBe("0%");
    });
  });

  describe("STATUS_CAIXINHA", () => {
    it("tem rótulo e cor para os quatro status do backend", () => {
      expect(STATUS_CAIXINHA.DENTRO_DO_LIMITE.rotulo).toBe("Dentro do limite");
      expect(STATUS_CAIXINHA.PROXIMO_DO_LIMITE.rotulo).toBe("Perto do limite");
      expect(STATUS_CAIXINHA.LIMITE_ALCANCADO.rotulo).toBe("Limite alcançado");
      expect(STATUS_CAIXINHA.ESTOURADA.barra).toBe("bg-destructive");
    });
  });

  describe("mês", () => {
    it("mesAtual usa mês 1–12", () => {
      expect(mesAtual(new Date(2026, 11, 7))).toEqual({ mes: 12, ano: 2026 });
      expect(mesAtual(new Date(2027, 0, 1))).toEqual({ mes: 1, ano: 2027 });
    });

    it("descreverMes escreve por extenso em pt-BR", () => {
      expect(descreverMes({ mes: 12, ano: 2026 })).toMatch(/dezembro.*2026/);
    });
  });

  describe("validarFormCaixinha", () => {
    it("formulário completo é válido", () => {
      expect(validarFormCaixinha(form())).toBeNull();
    });

    it("exige conta, categoria e valor positivo", () => {
      expect(validarFormCaixinha(form({ contaId: null }))).toMatch(/conta/);
      expect(validarFormCaixinha(form({ categoriaId: null }))).toMatch(/categoria/);
      expect(validarFormCaixinha(form({ valorPlanejado: 0 }))).toMatch(/maior que zero/);
      expect(validarFormCaixinha(form({ valorPlanejado: undefined }))).toMatch(/maior que zero/);
    });

    it("com categoria nova, pede o nome e dispensa a categoria escolhida", () => {
      expect(validarFormCaixinha(form({ criarCategoria: true, categoriaId: null, novaCategoria: "  " })))
        .toMatch(/nome/);
      expect(validarFormCaixinha(form({ criarCategoria: true, categoriaId: null, novaCategoria: "Carro" })))
        .toBeNull();
    });
  });
});
