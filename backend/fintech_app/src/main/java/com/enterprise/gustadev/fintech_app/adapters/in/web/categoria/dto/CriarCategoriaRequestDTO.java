package com.enterprise.gustadev.fintech_app.adapters.in.web.categoria.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CriarCategoriaRequestDTO(
        @NotBlank String nome,
        @NotBlank String tipo,
        String icone,
        String corHex,
        @Schema(description = "Só para despesa: FIXO (se repete com o mesmo valor todo mês) ou VARIAVEL. " +
                "Padrão: VARIAVEL.", example = "FIXO")
        @Pattern(regexp = "FIXO|VARIAVEL", message = "Natureza deve ser FIXO ou VARIAVEL")
        String natureza
) {}
