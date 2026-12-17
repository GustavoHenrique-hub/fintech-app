package com.enterprise.gustadev.fintech_app.adapters.out.email;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SmtpEmailAdapterTest {

    @Mock private ObjectProvider<JavaMailSender> mailSenderProvider;
    @Mock private JavaMailSender mailSender;

    @Test
    void deveFalharExplicitamenteQuandoSmtpNaoConfigurado() {
        when(mailSenderProvider.getIfAvailable()).thenReturn(null);
        SmtpEmailAdapter adapter = new SmtpEmailAdapter(mailSenderProvider, "", "", "FinSight");

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                adapter.enviarEmail("usuario@teste.com", "Assunto", "Texto", "<p>HTML</p>"));

        assertTrue(ex.getMessage().contains("MAIL_HOST"));
    }

    @Test
    void deveEnviarMimeMessageQuandoSmtpConfigurado() {
        MimeMessage mime = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSenderProvider.getIfAvailable()).thenReturn(mailSender);
        when(mailSender.createMimeMessage()).thenReturn(mime);

        SmtpEmailAdapter adapter = new SmtpEmailAdapter(
                mailSenderProvider, "smtp.gmail.com", "noreply@finsight.com", "FinSight");

        adapter.enviarEmail("usuario@teste.com", "Teste", "Corpo texto", "<p>Corpo html</p>");

        verify(mailSender, times(1)).send(mime);
    }
}
