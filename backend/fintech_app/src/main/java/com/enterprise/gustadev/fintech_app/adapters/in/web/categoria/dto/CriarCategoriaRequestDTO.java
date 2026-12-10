package com.enterprise.gustadev.fintech_app.adapters.in.web.categoria.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CriarCategoriaRequestDTO(
        @NotBlank @Size(max = 100) String nome,
        @NotBlank @Pattern(regexp = "RECEITA|GASTO|AMBOS", message = "Tipo deve ser RECEITA, GASTO ou AMBOS")
        String tipo,
        @Size(max = 50) String icone,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Cor deve estar no formato #RRGGBB")
        String corHex,
        @Schema(description = "Só para despesa: FIXO (se repete com o mesmo valor todo mês) ou VARIAVEL. " +
                "Padrão: VARIAVEL.", example = "FIXO")
        @Pattern(regexp = "FIXO|VARIAVEL", message = "Natureza deve ser FIXO ou VARIAVEL")
        String natureza
) {}
