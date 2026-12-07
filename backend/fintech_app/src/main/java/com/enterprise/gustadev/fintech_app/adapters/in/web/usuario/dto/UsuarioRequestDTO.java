package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Cadastro. {@code telegramChatId}, {@code whatsappChatId} e {@code emailVerificado}
 * continuam no contrato por compatibilidade, mas são IGNORADOS pelo servidor (proteção
 * contra mass assignment — ver UsuarioController#criar).
 */
public record UsuarioRequestDTO(
        @Size(max = 14) String cpf, // opcional: o app ainda não usa CPF (sem open finance)
        @NotBlank @Size(max = 150) String nome,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(min = 8, max = 128) String senha,
        @Size(max = 20) String telefone,
        Long telegramChatId,
        Long whatsappChatId,
        Boolean emailVerificado,
        @NotNull LocalDate dataNascimento
) {
}
