package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import java.math.BigDecimal;

/**
 * Situação do gasto de uma caixinha no mês, comparado ao valor planejado.
 *
 * <ul>
 *   <li>{@link #DENTRO_DO_LIMITE}: gastou menos de 80% do planejado;</li>
 *   <li>{@link #PROXIMO_DO_LIMITE}: de 80% até antes de 100%;</li>
 *   <li>{@link #LIMITE_ALCANCADO}: gastou exatamente o planejado;</li>
 *   <li>{@link #ESTOURADA}: gastou mais que o planejado.</li>
 * </ul>
 */
public enum StatusCaixinha {
    DENTRO_DO_LIMITE, PROXIMO_DO_LIMITE, LIMITE_ALCANCADO, ESTOURADA;

    /** A partir deste percentual consumido a caixinha passa a "próximo do limite". */
    public static final BigDecimal PERCENTUAL_ALERTA = new BigDecimal("80");

    public static StatusCaixinha de(BigDecimal gasto, BigDecimal planejado, BigDecimal percentualConsumido) {
        int comparacao = gasto.compareTo(planejado);
        if (comparacao > 0) return ESTOURADA;
        if (comparacao == 0) return LIMITE_ALCANCADO;
        if (percentualConsumido.compareTo(PERCENTUAL_ALERTA) >= 0) return PROXIMO_DO_LIMITE;
        return DENTRO_DO_LIMITE;
    }
}
