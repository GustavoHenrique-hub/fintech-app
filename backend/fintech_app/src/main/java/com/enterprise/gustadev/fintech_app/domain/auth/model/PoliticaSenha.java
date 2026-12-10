package com.enterprise.gustadev.fintech_app.domain.auth.model;

import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;

import java.nio.charset.StandardCharsets;

/**
 * Regras mínimas de senha (OWASP ASVS V2.1): pelo menos 8 caracteres e no máximo
 * 72 bytes em UTF-8 — o BCrypt ignora (ou recusa) o que passa disso, então aceitar uma
 * senha maior daria ao usuário uma falsa sensação de segurança.
 */
public final class PoliticaSenha {

    public static final int TAMANHO_MINIMO = 8;
    public static final int BYTES_MAXIMOS = 72;

    private PoliticaSenha() {}

    public static void validar(String senha) {
        if (senha == null || senha.isBlank()) {
            throw new UsuarioInvalidoException("Senha e obrigatoria");
        }
        if (senha.length() < TAMANHO_MINIMO) {
            throw new UsuarioInvalidoException("Senha deve ter pelo menos " + TAMANHO_MINIMO + " caracteres");
        }
        if (senha.getBytes(StandardCharsets.UTF_8).length > BYTES_MAXIMOS) {
            throw new UsuarioInvalidoException("Senha muito longa (maximo de " + BYTES_MAXIMOS + " bytes)");
        }
    }
}
