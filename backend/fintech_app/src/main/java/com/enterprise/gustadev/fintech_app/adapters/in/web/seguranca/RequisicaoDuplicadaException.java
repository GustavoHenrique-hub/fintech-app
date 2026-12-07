package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

/** Mesma {@code Idempotency-Key} ainda sendo processada: responde 409. */
public class RequisicaoDuplicadaException extends RuntimeException {
    public RequisicaoDuplicadaException() {
        super("Requisição duplicada: a operação com esta Idempotency-Key ainda está em andamento");
    }
}
