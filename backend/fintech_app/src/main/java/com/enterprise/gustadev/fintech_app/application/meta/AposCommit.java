package com.enterprise.gustadev.fintech_app.application.meta;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Executa um efeito colateral (notificação) só depois que o dinheiro foi gravado. Falha no
 * efeito nunca desfaz o depósito ou o débito (RN-NOT-05).
 */
public final class AposCommit {

    private static final Logger log = LoggerFactory.getLogger(AposCommit.class);

    private AposCommit() {
    }

    public static void executar(Runnable acao) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    rodarSemPropagar(acao);
                }
            });
        } else {
            rodarSemPropagar(acao);
        }
    }

    private static void rodarSemPropagar(Runnable acao) {
        try {
            acao.run();
        } catch (RuntimeException e) {
            log.warn("Efeito após commit falhou (o movimento já está gravado): {}", e.getMessage());
        }
    }
}
