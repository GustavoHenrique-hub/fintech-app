package com.enterprise.gustadev.fintech_app.domain.analiseia.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

/**
 * Resultado estruturado da análise financeira gerada pela IA real (Gemini)
 * sobre receitas, gastos e economias de um usuário.
 */
public record AnaliseFinanceiraIA(
        int scoreSaude,
        String classificacaoSaude,
        String resumoExecutivo,
        String analiseReceitas,
        String analiseGastos,
        String analiseEconomias,
        List<AlertaIA> alertas,
        List<RecomendacaoIA> recomendacoes,
        BigDecimal metaEconomiaSugerida,
        String modeloUtilizado,
        OffsetDateTime geradaEm,
        boolean emCache
) {
    public record AlertaIA(
            String titulo,
            String descricao,
            String severidade
    ) {}

    public record RecomendacaoIA(
            String titulo,
            String acao,
            String impactoEstimado
    ) {}

    public AnaliseFinanceiraIA comoCache() {
        return new AnaliseFinanceiraIA(
                scoreSaude,
                classificacaoSaude,
                resumoExecutivo,
                analiseReceitas,
                analiseGastos,
                analiseEconomias,
                alertas,
                recomendacoes,
                metaEconomiaSugerida,
                modeloUtilizado,
                geradaEm,
                true
        );
    }
}
