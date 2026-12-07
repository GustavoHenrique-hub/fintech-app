package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

import java.util.Map;

/**
 * Contrato de alto nível para qualquer regra de negócio (ex.: rotina da meia-noite
 * de débito automático das caixinhas/metas, alertas da IA, extratos processados)
 * notificar um usuário simultaneamente por Push (FCM) e E-mail (Firebase).
 */
public interface DisparadorNotificacaoPort {

    /**
     * Registra e dispara imediatamente notificação Push (FCM) + E-mail (Firebase)
     * para o usuário informado.
     */
    void notificarUsuario(Long usuarioId,
                          String usuarioCode,
                          String tipo,
                          String titulo,
                          String mensagem,
                          Map<String, String> dadosExtras);

    default void notificarUsuario(Long usuarioId,
                                  String usuarioCode,
                                  String tipo,
                                  String titulo,
                                  String mensagem) {
        notificarUsuario(usuarioId, usuarioCode, tipo, titulo, mensagem, Map.of());
    }
}
