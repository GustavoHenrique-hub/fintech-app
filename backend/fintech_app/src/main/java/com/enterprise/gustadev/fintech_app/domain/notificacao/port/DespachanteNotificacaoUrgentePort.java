package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

import java.util.Map;

/**
 * Porta para disparo imediato (fura-fila assíncrono) de notificações importantes
 * ({@code ALTA} ou {@code URGENTE}), sem aguardar a rotina horária do outbox.
 */
public interface DespachanteNotificacaoUrgentePort {

    void despacharAssincrono(Long notificacaoId, Map<String, String> dadosExtras);

    default void despacharAssincrono(Long notificacaoId) {
        despacharAssincrono(notificacaoId, Map.of());
    }
}
