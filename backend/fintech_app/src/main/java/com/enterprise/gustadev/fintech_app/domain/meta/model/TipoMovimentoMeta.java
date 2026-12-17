package com.enterprise.gustadev.fintech_app.domain.meta.model;

public enum TipoMovimentoMeta {
    /** O depósito do mês (o "check"): no máximo um válido por competência. */
    DEPOSITO_MENSAL,
    /** Dinheiro extra, fora do check mensal. */
    APORTE,
    /** Devolve um depósito mensal para a conta de onde ele saiu. Exige justificativa. */
    REVOGACAO,
    /** Retirada parcial ou total do saldo guardado. Exige justificativa (ou é o encerramento). */
    RESGATE;

    public boolean isEntrada() {
        return this == DEPOSITO_MENSAL || this == APORTE;
    }
}
