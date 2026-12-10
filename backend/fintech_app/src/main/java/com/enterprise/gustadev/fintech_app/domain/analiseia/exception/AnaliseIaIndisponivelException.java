package com.enterprise.gustadev.fintech_app.domain.analiseia.exception;

/**
 * Lançada quando o provedor de IA (Google Gemini) não está configurado ou
 * não conseguiu responder após as tentativas configuradas.
 */
public class AnaliseIaIndisponivelException extends RuntimeException {

    public AnaliseIaIndisponivelException(String message) {
        super(message);
    }

    public AnaliseIaIndisponivelException(String message, Throwable cause) {
        super(message, cause);
    }
}
