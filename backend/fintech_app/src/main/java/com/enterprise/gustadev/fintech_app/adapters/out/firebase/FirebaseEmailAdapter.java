package com.enterprise.gustadev.fintech_app.adapters.out.firebase;

import com.enterprise.gustadev.fintech_app.adapters.out.firestore.FirestoreSupport;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Dispara e-mails pelo ecossistema Firebase gravando um documento estruturado
 * na coleção {@code mail} do Cloud Firestore — formato padrão da extensão oficial
 * <b>Trigger Email from Firestore</b> ({@code firestore-send-email}).
 *
 * <p>Só é ativado quando {@code app.notificacoes.email.provider=firebase}.
 * Para uso com PostgreSQL, use {@code smtp} (padrão) ou {@code resend}.</p>
 */
@Component
@ConditionalOnProperty(name = "app.notificacoes.email.provider", havingValue = "firebase")
public class FirebaseEmailAdapter implements EnviadorEmailPort {

    private static final Logger log = LoggerFactory.getLogger(FirebaseEmailAdapter.class);

    private final ObjectProvider<FirestoreSupport> firestoreProvider;
    private final String colecaoEmail;

    public FirebaseEmailAdapter(
            ObjectProvider<FirestoreSupport> firestoreProvider,
            @Value("${firebase.mail-collection:mail}") String colecaoEmail) {
        this.firestoreProvider = firestoreProvider;
        this.colecaoEmail = colecaoEmail != null && !colecaoEmail.isBlank() ? colecaoEmail.trim() : "mail";
    }

    @Override
    public void enviarEmail(String destinatarioEmail, String assunto, String corpoTexto, String corpoHtml) {
        if (destinatarioEmail == null || destinatarioEmail.isBlank()) {
            throw new IllegalArgumentException("E-mail de destino é obrigatório");
        }

        FirestoreSupport fs = firestoreProvider.getIfAvailable();
        if (fs == null) {
            throw new IllegalStateException(
                    "Cloud Firestore não está ativo neste perfil para envio de e-mail via Firebase. "
                            + "Use EMAIL_PROVIDER=smtp ou EMAIL_PROVIDER=resend.");
        }

        Long id = fs.proximoId(colecaoEmail);
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("subject", assunto);
        message.put("text", corpoTexto);
        message.put("html", corpoHtml);

        Map<String, Object> doc = new LinkedHashMap<>();
        doc.put("to", List.of(destinatarioEmail));
        doc.put("message", message);
        doc.put("origem", "finsight-backend");
        doc.put("criadoEm", OffsetDateTime.now().toString());

        fs.salvarDoc(colecaoEmail, id, doc);
        log.info("E-mail '{}' enfileirado na coleção Firestore '{}' (doc={}) para {}.",
                assunto, colecaoEmail, id, destinatarioEmail);
    }
}
