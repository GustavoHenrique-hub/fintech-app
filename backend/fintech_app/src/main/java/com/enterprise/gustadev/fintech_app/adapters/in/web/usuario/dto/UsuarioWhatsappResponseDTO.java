package com.enterprise.gustadev.fintech_app.adapters.in.web.usuario.dto;

import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;

/** Visão mínima do usuário para o bot de WhatsApp — sem CPF, e-mail, telefone ou senha. */
public record UsuarioWhatsappResponseDTO(
        Long usuarioId,
        String usuarioCode,
        String nome,
        Long contaPadraoId
) {
    public static UsuarioWhatsappResponseDTO of(Usuario usuario, Long contaPadraoId) {
        return new UsuarioWhatsappResponseDTO(
                usuario.getIdUsuario(),
                usuario.getUsuarioCode(),
                usuario.getNome(),
                contaPadraoId
        );
    }
}
