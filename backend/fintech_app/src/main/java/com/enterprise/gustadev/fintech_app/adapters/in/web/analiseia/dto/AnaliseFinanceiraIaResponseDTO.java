package com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto;

import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record AnaliseFinanceiraIaResponseDTO(
        int scoreSaude,
        String classificacaoSaude,
        String resumoExecutivo,
        String analiseReceitas,
        String analiseGastos,
        String analiseEconomias,
        List<AlertaDTO> alertas,
        List<RecomendacaoDTO> recomendacoes,
        BigDecimal metaEconomiaSugerida,
        String modeloUtilizado,
        OffsetDateTime geradaEm,
        boolean emCache
) {
    public record AlertaDTO(String titulo, String descricao, String severidade) {}

    public record RecomendacaoDTO(String titulo, String acao, String impactoEstimado) {}

    public static AnaliseFinanceiraIaResponseDTO fromDomain(AnaliseFinanceiraIA domain) {
        return new AnaliseFinanceiraIaResponseDTO(
                domain.scoreSaude(),
                domain.classificacaoSaude(),
                domain.resumoExecutivo(),
                domain.analiseReceitas(),
                domain.analiseGastos(),
                domain.analiseEconomias(),
                domain.alertas().stream()
                        .map(a -> new AlertaDTO(a.titulo(), a.descricao(), a.severidade()))
                        .toList(),
                domain.recomendacoes().stream()
                        .map(r -> new RecomendacaoDTO(r.titulo(), r.acao(), r.impactoEstimado()))
                        .toList(),
                domain.metaEconomiaSugerida(),
                domain.modeloUtilizado(),
                domain.geradaEm(),
                domain.emCache()
        );
    }
}
