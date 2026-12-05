package com.fintech.model;

/** Valores aceitos pela coluna T_FIN_CONTAS_FINANCEIRAS.TIPO. */
public enum TipoConta {
    CORRENTE("corrente"),
    POUPANCA("poupanca"),
    CARTAO("cartao"),
    DINHEIRO("dinheiro"),
    INVESTIMENTO("investimento");

    private final String valorBanco;

    TipoConta(String valorBanco) {
        this.valorBanco = valorBanco;
    }

    public String getValorBanco() {
        return valorBanco;
    }

    public static TipoConta fromBanco(String valor) {
        for (TipoConta tipo : values()) {
            if (tipo.valorBanco.equals(valor)) {
                return tipo;
            }
        }
        throw new IllegalArgumentException("Tipo de conta desconhecido: " + valor);
    }
}
