package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

/**
 * Porta de saída para disparo de e-mails via Firebase (coleção {@code mail} no
 * Cloud Firestore para a extensão Trigger Email from Firestore).
 */
public interface EnviadorEmailPort {

    /**
     * Enfileira/dispara um e-mail para o destinatário informado.
     */
    void enviarEmail(String destinatarioEmail, String assunto, String corpoTexto, String corpoHtml);
}
