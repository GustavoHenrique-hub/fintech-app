package com.enterprise.gustadev.fintech_app.domain.shared.enums;

/**
 * De onde, dentro do app, uma transação nasceu. Complementa {@link OrigemTransacao}, que diz o
 * canal (manual, pdf, api, importado, sistema).
 *
 * <p>{@code META_DEPOSITO} e {@code META_RETIRADA} são transferências entre a conta e uma meta:
 * mudam o saldo da conta, mas não são receita nem gasto. {@code CAIXINHA_DEBITO_AUTO} é um gasto
 * fixo real, lançado pela rotina da meia-noite.
 */
public enum VinculoTransacao {
    NENHUM, META_DEPOSITO, META_RETIRADA, CAIXINHA_DEBITO_AUTO;

    public boolean isMeta() {
        return this == META_DEPOSITO || this == META_RETIRADA;
    }
}
