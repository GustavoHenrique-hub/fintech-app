package com.enterprise.gustadev.fintech_app.adapters.out.email;

import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Envia e-mails reais pela API HTTP do Resend ({@code POST https://api.resend.com/emails}),
 * útil em servidores/nuvens onde portas SMTP (25/587) são bloqueadas.
 *
 * <p>Ative com {@code EMAIL_PROVIDER=resend}, {@code RESEND_API_KEY} e {@code EMAIL_FROM}.</p>
 */
@Component
@ConditionalOnProperty(name = "app.notificacoes.email.provider", havingValue = "resend")
public class ResendEmailAdapter implements EnviadorEmailPort {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailAdapter.class);
    private static final URI RESEND_ENDPOINT = URI.create("https://api.resend.com/emails");

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String remetenteEmail;
    private final String remetenteNome;

    public ResendEmailAdapter(
            ObjectMapper objectMapper,
            @Value("${app.notificacoes.email.resend.api-key:}") String apiKey,
            @Value("${app.notificacoes.email.from:}") String remetenteEmail,
            @Value("${app.notificacoes.email.from-name:FinSight}") String remetenteNome) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.remetenteEmail = remetenteEmail != null ? remetenteEmail.trim() : "";
        this.remetenteNome = remetenteNome != null && !remetenteNome.isBlank() ? remetenteNome.trim() : "FinSight";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Override
    public void enviarEmail(String destinatarioEmail, String assunto, String corpoTexto, String corpoHtml) {
        if (destinatarioEmail == null || destinatarioEmail.isBlank()) {
            throw new IllegalArgumentException("E-mail de destino é obrigatório");
        }
        if (apiKey.isBlank()) {
            throw new IllegalStateException("Resend não configurado: defina RESEND_API_KEY.");
        }
        if (remetenteEmail.isBlank()) {
            throw new IllegalStateException("Remetente não configurado: defina EMAIL_FROM.");
        }

        String fromHeader = remetenteEmail.contains("<")
                ? remetenteEmail
                : remetenteNome + " <" + remetenteEmail + ">";

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("from", fromHeader);
        payload.put("to", List.of(destinatarioEmail.trim()));
        payload.put("subject", assunto != null ? assunto : "Notificação FinSight");
        if (corpoTexto != null) payload.put("text", corpoTexto);
        if (corpoHtml != null && !corpoHtml.isBlank()) payload.put("html", corpoHtml);

        try {
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder(RESEND_ENDPOINT)
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException(
                        "Resend rejeitou o envio (HTTP " + response.statusCode() + "): " + response.body());
            }
            log.info("E-mail Resend '{}' enviado com sucesso para {}.", assunto, destinatarioEmail);
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            throw new IllegalStateException("Falha ao enviar e-mail via Resend: " + e.getMessage(), e);
        }
    }
}
