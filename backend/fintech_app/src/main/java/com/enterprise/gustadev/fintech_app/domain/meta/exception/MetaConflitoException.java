package com.enterprise.gustadev.fintech_app.domain.meta.exception;

/** O pedido conflita com o estado atual da meta, por exemplo o mês já depositado (responde 409). */
public class MetaConflitoException extends RuntimeException {
    public MetaConflitoException(String message) {
        super(message);
    }
}
