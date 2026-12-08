package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto;

import jakarta.validation.constraints.NotBlank;

public record ExcluirContaRequestDTO(
        @NotBlank(message = "Senha atual e obrigatoria") String senhaAtual
) {
}
