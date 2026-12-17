package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

import java.util.Map;

/**
 * Porta de saída para envio de notificações Push via Firebase Cloud Messaging (FCM).
 */
public interface EnviadorPushPort {

    /**
     * Envia uma notificação push para todos os dispositivos ativos do usuário.
     *
     * @return quantidade de dispositivos que receberam o push com sucesso.
     */
    int enviarParaUsuario(Long usuarioId, String titulo, String mensagem, Map<String, String> dadosExtras);
}
