package com.enterprise.gustadev.fintech_app.domain.meta.model;

/** Como o card mostra cada mês da meta (o "check-box" mensal). */
public enum EstadoCompetenciaMeta {
    /** Mês corrente, ainda sem depósito e antes do dia do depósito. */
    PENDENTE,
    /** Depositado por clique do usuário. */
    DEPOSITADO,
    /** Depositado pela rotina da meia-noite. */
    DEPOSITADO_AUTO,
    /** Mês corrente, passou do dia do depósito e não houve saldo. A rotina tenta de novo toda noite. */
    ATRASADO,
    /** O depósito do mês foi revogado com justificativa e não foi refeito. */
    REVOGADO,
    /** O mês terminou sem depósito. */
    PULADO,
    /** Mês corrente com a meta pausada. */
    PAUSADO
}
