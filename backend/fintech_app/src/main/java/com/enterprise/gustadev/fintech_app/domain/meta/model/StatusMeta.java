package com.enterprise.gustadev.fintech_app.domain.meta.model;

public enum StatusMeta {
    /** Recebe depósitos (pelo clique ou pela rotina da meia-noite). */
    ATIVA,
    /** Não recebe depósito automático; o saldo guardado continua na meta. */
    PAUSADA,
    /** Guardado chegou ao alvo. O check mensal some. */
    CONCLUIDA,
    /** Encerrada pelo usuário: o saldo voltou para uma conta e a meta saiu da lista. */
    ENCERRADA
}
