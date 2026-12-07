package com.enterprise.gustadev.fintech_app.adapters.out.firebase;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.AndroidConfig;
import com.google.firebase.messaging.AndroidNotification;
import com.google.firebase.messaging.ApnsConfig;
import com.google.firebase.messaging.Aps;
import com.google.firebase.messaging.BatchResponse;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.MulticastMessage;
import com.google.firebase.messaging.Notification;
import com.google.firebase.messaging.SendResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Envia notificações push reais via Firebase Cloud Messaging (FCM HTTP v1)
 * para todos os dispositivos ativos de um usuário e limpa automaticamente
 * tokens inválidos ou desinstalados ({@code UNREGISTERED}).
 */
@Component
public class FirebaseFcmPushAdapter implements EnviadorPushPort {

    private static final Logger log = LoggerFactory.getLogger(FirebaseFcmPushAdapter.class);
    private static final String ANDROID_CHANNEL_ID = "finsight_alertas";

    private final DispositivoUsuarioRepositoryPort dispositivoRepository;

    public FirebaseFcmPushAdapter(DispositivoUsuarioRepositoryPort dispositivoRepository) {
        this.dispositivoRepository = dispositivoRepository;
    }

    @Override
    public int enviarParaUsuario(Long usuarioId, String titulo, String mensagem, Map<String, String> dadosExtras) {
        List<DispositivoUsuario> dispositivos = dispositivoRepository.listarAtivosPorUsuario(usuarioId);
        if (dispositivos.isEmpty()) {
            log.debug("Usuário {} não possui dispositivos FCM registrados — push registrado apenas no histórico.", usuarioId);
            return 0;
        }

        if (FirebaseApp.getApps().isEmpty()) {
            log.warn("FirebaseApp não inicializado (modo local/emulador sem credenciais) — push FCM ignorado para usuário {}.", usuarioId);
            return 0;
        }

        List<String> tokens = dispositivos.stream()
                .map(DispositivoUsuario::getFcmToken)
                .filter(t -> t != null && !t.isBlank())
                .distinct()
                .toList();

        if (tokens.isEmpty()) return 0;

        MulticastMessage.Builder builder = MulticastMessage.builder()
                .setNotification(Notification.builder()
                        .setTitle(titulo)
                        .setBody(mensagem)
                        .build())
                .setAndroidConfig(AndroidConfig.builder()
                        .setPriority(AndroidConfig.Priority.HIGH)
                        .setNotification(AndroidNotification.builder()
                                .setChannelId(ANDROID_CHANNEL_ID)
                                .setSound("default")
                                .build())
                        .build())
                .setApnsConfig(ApnsConfig.builder()
                        .setAps(Aps.builder().setSound("default").build())
                        .build())
                .addAllTokens(tokens);

        if (dadosExtras != null && !dadosExtras.isEmpty()) {
            builder.putAllData(dadosExtras);
        }

        try {
            BatchResponse response = FirebaseMessaging.getInstance().sendEachForMulticast(builder.build());
            limparTokensInvalidos(tokens, response);
            log.info("FCM push enviado para usuário {}: {}/{} dispositivos entregues.",
                    usuarioId, response.getSuccessCount(), tokens.size());
            return response.getSuccessCount();
        } catch (FirebaseMessagingException e) {
            throw new IllegalStateException("Falha ao enviar push FCM: " + e.getMessage(), e);
        }
    }

    private void limparTokensInvalidos(List<String> tokens, BatchResponse response) {
        List<SendResponse> respostas = response.getResponses();
        for (int i = 0; i < respostas.size() && i < tokens.size(); i++) {
            SendResponse r = respostas.get(i);
            if (!r.isSuccessful() && r.getException() != null) {
                MessagingErrorCode code = r.getException().getMessagingErrorCode();
                if (code == MessagingErrorCode.UNREGISTERED || code == MessagingErrorCode.INVALID_ARGUMENT) {
                    String tokenInvalido = tokens.get(i);
                    dispositivoRepository.desativarPorToken(tokenInvalido);
                    log.info("Token FCM inválido/desinstalado removido automaticamente (código: {}).", code);
                }
            }
        }
    }
}
