package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import com.enterprise.gustadev.fintech_app.application.meta.usecase.ConsultarMetasUseCase;

import java.util.List;

public record DetalheMetaResponseDTO(MetaResponseDTO meta, List<MovimentoMetaResponseDTO> movimentos) {
    public static DetalheMetaResponseDTO fromDomain(ConsultarMetasUseCase.DetalheMeta d) {
        List<MovimentoMetaResponseDTO> movimentos = new java.util.ArrayList<>(
                d.movimentos().stream().map(MovimentoMetaResponseDTO::fromDomain).toList());
        java.util.Collections.reverse(movimentos); // mais recente primeiro
        return new DetalheMetaResponseDTO(MetaResponseDTO.fromDomain(d.resumo()), movimentos);
    }
}
