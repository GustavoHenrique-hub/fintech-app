package com.enterprise.gustadev.fintech_app.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.FirestoreOptions;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.cloud.FirestoreClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Inicializa o cliente do Cloud Firestore quando {@code app.persistence.provider=firestore}.
 *
 * <p>Ordem de resolução:
 * <ol>
 *   <li>{@code firebase.emulator-host} / {@code FIRESTORE_EMULATOR_HOST} → conecta no Firebase Emulator local sem credenciais.</li>
 *   <li>{@code firebase.credentials-path} / {@code FIREBASE_CREDENTIALS_PATH} → carrega o {@code serviceAccountKey.json}.</li>
 *   <li>Fallback → Application Default Credentials (ADC / {@code GOOGLE_APPLICATION_CREDENTIALS}).</li>
 * </ol>
 */
@Configuration
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "firestore")
public class FirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(FirebaseConfig.class);

    @Bean
    public Firestore firestore(
            @Value("${firebase.project-id:fintech-app-local}") String projectId,
            @Value("${firebase.database-id:(default)}") String databaseId,
            @Value("${firebase.credentials-path:}") String credentialsPath,
            @Value("${firebase.emulator-host:}") String emulatorHost) throws IOException {

        String dbId = (databaseId != null && !databaseId.isBlank()) ? databaseId.trim() : "(default)";
        String emulador = (emulatorHost != null && !emulatorHost.isBlank())
                ? emulatorHost.trim()
                : System.getenv("FIRESTORE_EMULATOR_HOST");

        if (emulador != null && !emulador.isBlank()) {
            log.info("Conectando ao Cloud Firestore Emulator em {} (projeto: {}, database: {})", emulador, projectId, dbId);
            return FirestoreOptions.newBuilder()
                    .setProjectId(projectId)
                    .setDatabaseId(dbId)
                    .setEmulatorHost(emulador)
                    .setCredentials(new FirestoreOptions.EmulatorCredentials())
                    .build()
                    .getService();
        }

        GoogleCredentials credentials;
        if (credentialsPath != null && !credentialsPath.isBlank()) {
            log.info("Inicializando Firebase Admin SDK com credenciais em {} (projeto: {}, database: {})",
                    credentialsPath, projectId, dbId);
            try (InputStream stream = new FileInputStream(credentialsPath.trim())) {
                credentials = GoogleCredentials.fromStream(stream);
            }
        } else {
            log.info("Inicializando Firebase Admin SDK via Application Default Credentials (projeto: {}, database: {})",
                    projectId, dbId);
            credentials = GoogleCredentials.getApplicationDefault();
        }

        FirebaseOptions options = FirebaseOptions.builder()
                .setCredentials(credentials)
                .setProjectId(projectId)
                .build();

        FirebaseApp app = FirebaseApp.getApps().isEmpty()
                ? FirebaseApp.initializeApp(options)
                : FirebaseApp.getInstance();

        return "(default)".equals(dbId)
                ? FirestoreClient.getFirestore(app)
                : FirestoreClient.getFirestore(app, dbId);
    }
}
