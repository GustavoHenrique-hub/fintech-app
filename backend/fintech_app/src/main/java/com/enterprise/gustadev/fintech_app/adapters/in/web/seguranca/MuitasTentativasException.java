package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

/** Limite de tentativas estourado: vira 429 Too Many Requests com Retry-After. */
public class MuitasTentativasException extends RuntimeException {

    private final long segundosParaLiberar;

    public MuitasTentativasException(long segundosParaLiberar) {
        super("Muitas tentativas. Aguarde alguns minutos e tente novamente.");
        this.segundosParaLiberar = segundosParaLiberar;
    }

    public long getSegundosParaLiberar() {
        return segundosParaLiberar;
    }
}
