package com.enterprise.gustadev.fintech_app.domain.meta.exception;

/** Regra de negócio da meta violada (responde 400). */
public class MetaInvalidaException extends RuntimeException {
    public MetaInvalidaException(String message) {
        super(message);
    }
}
