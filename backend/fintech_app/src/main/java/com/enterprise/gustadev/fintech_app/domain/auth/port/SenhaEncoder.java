package com.enterprise.gustadev.fintech_app.domain.auth.port;

public interface SenhaEncoder {
    String encode(String senha);
    boolean matches(String senhaPlana, String senhaHash);

    /**
     * {@code true} quando o valor guardado não está no formato/custo atual (ex.: senha
     * legada em texto puro) e deve ser regravado com {@link #encode(String)} assim que o
     * usuário provar que conhece a senha (login bem-sucedido).
     */
    default boolean precisaRehash(String senhaHash) {
        return false;
    }
}
