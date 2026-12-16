package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

import com.enterprise.gustadev.fintech_app.domain.shared.enums.PrioridadeNotificacao;

import java.util.Map;

/**
 * Contrato de alto nível para qualquer regra de negócio (ex.: rotina da meia-noite
 * de débito automático das caixinhas/metas, alertas da IA, extratos processados)
 * notificar um usuário por Push e E-mail respeitando prioridade.
 *
 * <p>Notificações {@link PrioridadeNotificacao#ALTA} e {@link PrioridadeNotificacao#URGENTE}
 * furam a fila e são disparadas imediatamente de forma assíncrona.
 * Notificações {@link PrioridadeNotificacao#NORMAL} e {@link PrioridadeNotificacao#BAIXA}
 * ficam na fila e são enviadas na rotina horária.</p>
 */
public interface DisparadorNotificacaoPort {

    /**
     * Registra e dispara notificação Push + E-mail para o usuário informado
     * (prioridade padrão: {@link PrioridadeNotificacao#ALTA}, disparo imediato).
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
                                  String mensagem,
                                  Map<String, String> dadosExtras,
                                  PrioridadeNotificacao prioridade) {
        notificarUsuario(usuarioId, usuarioCode, tipo, titulo, mensagem, dadosExtras);
    }

    default void notificarUsuario(Long usuarioId,
                                  String usuarioCode,
                                  String tipo,
                                  String titulo,
                                  String mensagem) {
        notificarUsuario(usuarioId, usuarioCode, tipo, titulo, mensagem, Map.of());
    }
}
