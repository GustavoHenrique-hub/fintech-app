package com.enterprise.gustadev.fintech_app.domain.meta.model;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

/**
 * O que o card da meta precisa: estado do mês corrente, histórico mensal e previsões.
 *
 * @param previsaoConclusao   mês em que o alvo é alcançado no ritmo atual ({@code null} se já chegou)
 * @param valorMensalParaPrazo quanto guardar por mês para chegar até a data-limite ({@code null} sem prazo)
 * @param noPrazo             {@code null} sem data-limite; senão, se a previsão cabe no prazo
 */
public record ResumoMeta(
        Meta meta,
        EstadoCompetenciaMeta estadoMesAtual,
        boolean podeMarcarMes,
        BigDecimal valorDoProximoDeposito,
        BigDecimal percentual,
        int mesesRestantes,
        YearMonth previsaoConclusao,
        BigDecimal valorMensalParaPrazo,
        Boolean noPrazo,
        int revogacoesRestantesNoMes,
        List<CompetenciaMeta> competencias
) {
}
