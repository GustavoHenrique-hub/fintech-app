package com.enterprise.gustadev.fintech_app.domain.shared.exception;

/**
 * Recurso inexistente <b>ou</b> que não pertence ao usuário autenticado.
 *
 * <p>As duas situações respondem igual (404, mesma mensagem) de propósito: assim a API
 * não confirma a existência de IDs de outros usuários (evita enumeração / BOLA).
 */
public class RecursoNaoEncontradoException extends RuntimeException {

    public static final String MENSAGEM_PADRAO = "Recurso não encontrado";

    public RecursoNaoEncontradoException() {
        super(MENSAGEM_PADRAO);
    }
}
