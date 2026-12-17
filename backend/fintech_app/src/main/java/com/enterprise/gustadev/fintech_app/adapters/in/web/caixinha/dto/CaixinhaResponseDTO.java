package com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record CaixinhaResponseDTO(
        Long id,
        String code,
        Long contaId,
        String contaCode,
        Long categoriaId,
        String categoriaCode,
        BigDecimal valorPlanejado,
        boolean recorrente,
        int mesReferencia,
        int anoReferencia,
        boolean ativa,
        boolean debitoAutomatico,
        Integer diaDebito,
        OffsetDateTime criadoEm,
        OffsetDateTime atualizadoEm
) {
    public static CaixinhaResponseDTO fromDomain(CaixinhaOrcamento c) {
        return new CaixinhaResponseDTO(c.getId(), c.getCode(), c.getContaId(), c.getContaCode(),
                c.getCategoriaId(), c.getCategoriaCode(), c.getValorPlanejado(), c.isRecorrente(),
                c.getMesReferencia(), c.getAnoReferencia(), c.isAtiva(), c.isDebitoAutomatico(),
                c.getDiaDebito() != null ? c.getDiaDebito().intValue() : null, c.getCriadoEm(), c.getAtualizadoEm());
    }
}
