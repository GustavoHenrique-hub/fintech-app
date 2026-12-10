package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import com.enterprise.gustadev.fintech_app.domain.meta.model.CompetenciaMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.ResumoMeta;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Meta com o que o card precisa: estado do check do mês, histórico e previsões. */
public record MetaResponseDTO(
        Long id,
        String code,
        String nome,
        String icone,
        String corHex,
        Long contaId,
        String contaCode,
        BigDecimal valorAlvo,
        BigDecimal valorMensal,
        int diaDeposito,
        LocalDate dataLimite,
        BigDecimal valorGuardado,
        BigDecimal faltante,
        BigDecimal percentual,
        String status,
        String inicio,
        String estadoMesAtual,
        boolean podeMarcarMes,
        BigDecimal valorDoProximoDeposito,
        int mesesRestantes,
        String previsaoConclusao,
        BigDecimal valorMensalParaPrazo,
        Boolean noPrazo,
        int revogacoesRestantesNoMes,
        List<Competencia> competencias
) {
    public record Competencia(String competencia, String estado, BigDecimal valor,
                              Long movimentoId, String movimentoCode) {
        static Competencia de(CompetenciaMeta c) {
            return new Competencia(c.competencia().toString(), c.estado().name(), c.valor(),
                    c.movimentoId(), c.movimentoCode());
        }
    }

    public static MetaResponseDTO fromDomain(ResumoMeta r) {
        Meta m = r.meta();
        return new MetaResponseDTO(m.getId(), m.getCode(), m.getNome(), m.getIcone(), m.getCorHex(),
                m.getContaId(), m.getContaCode(), m.getValorAlvo(), m.getValorMensal(), m.getDiaDeposito(),
                m.getDataLimite(), m.getValorGuardado(), m.faltante(), r.percentual(), m.getStatus().name(),
                m.inicio().toString(), r.estadoMesAtual().name(), r.podeMarcarMes(), r.valorDoProximoDeposito(),
                r.mesesRestantes(), r.previsaoConclusao() != null ? r.previsaoConclusao().toString() : null,
                r.valorMensalParaPrazo(), r.noPrazo(), r.revogacoesRestantesNoMes(),
                r.competencias().stream().map(Competencia::de).toList());
    }
}
