import { describe, expect, it } from "vitest";
import { dataISO, formatCompetencia, larguraMeta, validarFormMeta, validarJustificativa, type FormMeta } from "@/lib/metas";

const base: FormMeta = {
  contaId: 1, nome: "Carro novo", icone: "car", valorAlvo: 40000, valorMensal: 800, diaDeposito: 10, dataLimite: undefined,
};
const hoje = new Date(2026, 11, 7);

describe("metas", () => {
  it("aceita um formulário válido", () => {
    expect(validarFormMeta(base, hoje)).toBeNull();
  });

  it("recusa mensal maior que o alvo, dia fora de 1–28 e prazo no passado", () => {
    expect(validarFormMeta({ ...base, valorMensal: 50000 }, hoje)).toMatch(/não pode passar/);
    expect(validarFormMeta({ ...base, diaDeposito: 29 }, hoje)).toMatch(/1 a 28/);
    expect(validarFormMeta({ ...base, dataLimite: new Date(2026, 11, 7) }, hoje)).toMatch(/futuro/);
    expect(validarFormMeta({ ...base, contaId: null }, hoje)).toMatch(/conta/);
  });

  it("exige justificativa de 10 a 280 caracteres", () => {
    expect(validarJustificativa("curta")).not.toBeNull();
    expect(validarJustificativa("precisei pagar o conserto")).toBeNull();
    expect(validarJustificativa("x".repeat(281))).not.toBeNull();
  });

  it("formata competência e data sem fuso", () => {
    expect(formatCompetencia("2026-12")).toBe("dez/26");
    expect(formatCompetencia("2027-01", true)).toBe("jan/2027");
    expect(dataISO(new Date(2028, 5, 30))).toBe("2028-06-30");
  });

  it("limita a barra entre 0 e 100", () => {
    expect(larguraMeta(-5)).toBe(0);
    expect(larguraMeta(42.4)).toBe(42.4);
    expect(larguraMeta(130)).toBe(100);
  });
});
