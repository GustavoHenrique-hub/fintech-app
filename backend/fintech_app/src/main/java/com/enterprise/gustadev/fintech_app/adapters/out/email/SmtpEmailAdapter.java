package com.enterprise.gustadev.fintech_app.adapters.out.email;

import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;

/**
 * Envia e-mails reais via SMTP ({@link JavaMailSender}), completamente desacoplado do Firestore.
 *
 * <p>Compatível com qualquer provedor SMTP: Gmail (App Password), Brevo ({@code smtp-relay.brevo.com}),
 * Resend SMTP ({@code smtp.resend.com}), Amazon SES, Mailtrap ou Mailpit local.</p>
 *
 * <p>Nunca simula sucesso: se {@code MAIL_HOST} ou as credenciais não estiverem configuradas,
 * lança {@link IllegalStateException} para que a notificação permaneça com {@code enviada=false}
 * e registre o motivo real em {@code erro}.</p>
 */
@Component
@ConditionalOnProperty(name = "app.notificacoes.email.provider", havingValue = "smtp", matchIfMissing = true)
public class SmtpEmailAdapter implements EnviadorEmailPort {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailAdapter.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailHost;
    private final String remetenteEmail;
    private final String remetenteNome;

    public SmtpEmailAdapter(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.notificacoes.email.from:${spring.mail.username:}}") String remetenteEmail,
            @Value("${app.notificacoes.email.from-name:FinSight}") String remetenteNome) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailHost = mailHost != null ? mailHost.trim() : "";
        this.remetenteEmail = remetenteEmail != null ? remetenteEmail.trim() : "";
        this.remetenteNome = remetenteNome != null && !remetenteNome.isBlank() ? remetenteNome.trim() : "FinSight";
    }

    @Override
    public void enviarEmail(String destinatarioEmail, String assunto, String corpoTexto, String corpoHtml) {
        if (destinatarioEmail == null || destinatarioEmail.isBlank()) {
            throw new IllegalArgumentException("E-mail de destino é obrigatório");
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailHost.isBlank()) {
            throw new IllegalStateException(
                    "Envio de e-mail SMTP não configurado: defina MAIL_HOST, MAIL_PORT, MAIL_USERNAME e MAIL_PASSWORD.");
        }
        if (remetenteEmail.isBlank()) {
            throw new IllegalStateException(
                    "Remetente de e-mail não configurado: defina EMAIL_FROM ou MAIL_USERNAME.");
        }

        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
            helper.setFrom(remetenteEmail, remetenteNome);
            helper.setTo(destinatarioEmail.trim());
            helper.setSubject(assunto != null ? assunto : "Notificação FinSight");

            String texto = corpoTexto != null ? corpoTexto : "";
            String html = (corpoHtml != null && !corpoHtml.isBlank()) ? corpoHtml : texto;
            helper.setText(texto, html);

            mailSender.send(mime);
            log.info("E-mail SMTP '{}' enviado com sucesso para {}.", assunto, destinatarioEmail);
        } catch (MailException | MessagingException | UnsupportedEncodingException e) {
            throw new IllegalStateException("Falha ao enviar e-mail via SMTP: " + e.getMessage(), e);
        }
    }
}
