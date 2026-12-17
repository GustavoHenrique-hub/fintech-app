package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MovimentoMetaResponseDTO(
        Long id,
        String code,
        String tipo,
        BigDecimal valor,
        String competencia,
        boolean automatico,
        String justificativa,
        Long contaId,
        String contaCode,
        Long movimentoRevogadoId,
        OffsetDateTime revogadoEm,
        Long transacaoId,
        String transacaoCode,
        OffsetDateTime criadoEm
) {
    public static MovimentoMetaResponseDTO fromDomain(MovimentoMeta m) {
        return new MovimentoMetaResponseDTO(m.getId(), m.getCode(), m.getTipo().name(), m.getValor(),
                m.getCompetencia(), m.isAutomatico(), m.getJustificativa(), m.getContaId(), m.getContaCode(),
                m.getMovimentoRevogadoId(), m.getRevogadoEm(), m.getTransacaoId(), m.getTransacaoCode(),
                m.getCriadoEm());
    }
}
