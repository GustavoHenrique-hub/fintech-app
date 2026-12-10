package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AlterarSenhaRequestDTO(
        @NotBlank @Size(max = 128) String senhaAtual,
        @NotBlank @Size(min = 8, max = 128) String novaSenha
) {
}
