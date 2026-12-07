package com.enterprise.gustadev.fintech_app.adapters.in.web.analiseia.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record GerarAnaliseIaRequestDTO(
        @Schema(description = "ID da conta específica a analisar. Se nulo, consolida todas as contas ativas do usuário.")
        Long contaId,

        @NotNull(message = "Data de início é obrigatória")
        @Schema(description = "Data inicial do período analisado (YYYY-MM-DD)", example = "2026-12-01")
        LocalDate inicio,

        @NotNull(message = "Data de fim é obrigatória")
        @Schema(description = "Data final do período analisado (YYYY-MM-DD)", example = "2026-12-31")
        LocalDate fim,

        @Schema(description = "Quando true, ignora o cache de 15 minutos e solicita uma nova análise ao Gemini.")
        Boolean forcarAtualizacao
) {}
