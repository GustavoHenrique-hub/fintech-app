package com.enterprise.gustadev.fintech_app.config;

import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.DispararNotificacaoFirebaseUseCase;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.GerenciarDispositivoUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Configuração isolada da infraestrutura de notificações Push (FCM) e E-mail (Firebase),
 * incluindo o processador de fila ({@code outbox}) para notificações criadas como pendentes.
 */
@Configuration
@EnableScheduling
public class NotificacaoFirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(NotificacaoFirebaseConfig.class);

    @Bean
    public DispararNotificacaoFirebaseUseCase dispararNotificacaoFirebaseUseCase(
            NotificacaoRepositoryPort notificacaoRepository,
            UsuarioRepositoryPort usuarioRepository,
            EnviadorPushPort enviadorPush,
            EnviadorEmailPort enviadorEmail) {
        return new DispararNotificacaoFirebaseUseCase(
                notificacaoRepository, usuarioRepository, enviadorPush, enviadorEmail);
    }

    @Bean
    public GerenciarDispositivoUsuarioUseCase gerenciarDispositivoUsuarioUseCase(
            DispositivoUsuarioRepositoryPort dispositivoRepository) {
        return new GerenciarDispositivoUsuarioUseCase(dispositivoRepository);
    }

    @Bean
    @ConditionalOnProperty(name = "firebase.notificacoes.outbox-enabled", havingValue = "true", matchIfMissing = true)
    public OutboxNotificacoesScheduler outboxNotificacoesScheduler(
            DispararNotificacaoFirebaseUseCase dispararUseCase) {
        return new OutboxNotificacoesScheduler(dispararUseCase);
    }

    public static class OutboxNotificacoesScheduler {

        private final DispararNotificacaoFirebaseUseCase dispararUseCase;

        public OutboxNotificacoesScheduler(DispararNotificacaoFirebaseUseCase dispararUseCase) {
            this.dispararUseCase = dispararUseCase;
        }

        @Scheduled(fixedDelayString = "${firebase.notificacoes.outbox-interval-ms:30000}", initialDelay = 15000)
        public void processarFila() {
            try {
                int qtd = dispararUseCase.processarPendentes();
                if (qtd > 0) {
                    log.info("Fila de notificações Firebase: {} notificação(ões) processada(s).", qtd);
                }
            } catch (Exception e) {
                log.warn("Erro ao processar fila de notificações Firebase: {}", e.getMessage());
            }
        }
    }
}
