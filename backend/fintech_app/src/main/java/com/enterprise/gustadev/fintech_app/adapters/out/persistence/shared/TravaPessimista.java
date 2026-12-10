package com.enterprise.gustadev.fintech_app.adapters.out.persistence.shared;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Trava de linha ({@code SELECT ... FOR UPDATE}) para registros que guardam dinheiro
 * (saldo da conta, estado de estorno/cancelamento da transação).
 *
 * <p>Só trava quando há uma transação de ESCRITA ativa — ou seja, quando a leitura faz
 * parte de um caso de uso {@code @Transactional} que vai alterar o registro. Assim duas
 * requisições simultâneas sobre a mesma conta (duplo clique, app + bot) são serializadas
 * no banco e nenhuma sobrescreve o saldo calculado pela outra (lost update).
 * Leituras fora de transação (telas, listagens) seguem sem trava.
 *
 * <p>O {@code refresh} com trava relê o estado do banco DEPOIS de obter o lock — se a
 * entidade já estava no contexto de persistência (carregada antes por outro caminho),
 * o valor antigo em memória é descartado.
 */
public final class TravaPessimista {

    private TravaPessimista() {}

    public static boolean emTransacaoDeEscrita() {
        return TransactionSynchronizationManager.isActualTransactionActive()
                && !TransactionSynchronizationManager.isCurrentTransactionReadOnly();
    }

    /** Trava e relê a entidade gerenciada, se houver transação de escrita ativa. */
    public static <T> T travar(EntityManager entityManager, T entidade) {
        if (entidade != null && entityManager != null && emTransacaoDeEscrita()) {
            // flush antes: alterações ainda pendentes desta mesma transação (ex.: revisão em
            // lote sobre a mesma conta) vão para o banco e voltam no refresh, em vez de
            // serem descartadas por ele.
            entityManager.flush();
            entityManager.refresh(entidade, LockModeType.PESSIMISTIC_WRITE);
        }
        return entidade;
    }
}
