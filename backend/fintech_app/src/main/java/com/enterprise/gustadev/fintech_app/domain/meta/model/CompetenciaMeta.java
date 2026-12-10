package com.enterprise.gustadev.fintech_app.domain.meta.model;

import java.math.BigDecimal;
import java.time.YearMonth;

/** Um mês da faixa de histórico do card: estado do check e o depósito que o explica, se houver. */
public record CompetenciaMeta(
        YearMonth competencia,
        EstadoCompetenciaMeta estado,
        BigDecimal valor,
        Long movimentoId,
        String movimentoCode
) {
}
