package com.enterprise.gustadev.fintech_app.domain.auth.exception;

public class AcessoNegadoException extends RuntimeException {
    public AcessoNegadoException(String message) {
        super(message);
    }
}
