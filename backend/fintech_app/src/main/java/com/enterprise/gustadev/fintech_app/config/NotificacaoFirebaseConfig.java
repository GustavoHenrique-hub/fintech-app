package com.enterprise.gustadev.fintech_app.config;

import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.DispararNotificacaoFirebaseUseCase;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.GerenciarDispositivoUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DespachanteNotificacaoUrgentePort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.Map;
import java.util.concurrent.Executor;

/**
 * Configuração da infraestrutura de notificações (Push e E-mail):
 * <ul>
 *   <li><b>Fila horária ({@link OutboxNotificacoesScheduler}):</b> roda a cada 1 hora
 *       (padrão {@code 3600000} ms), processando pendências ordenadas por prioridade.</li>
 *   <li><b>Fura-fila assíncrono ({@link AsyncDespachanteNotificacaoUrgente}):</b> dispara
 *       notificações {@code ALTA} e {@code URGENTE} imediatamente em pool dedicado,
 *       sem aguardar o ciclo de 1 hora e sem bloquear a requisição HTTP.</li>
 * </ul>
 */
@Configuration
@EnableScheduling
@EnableAsync
public class NotificacaoFirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(NotificacaoFirebaseConfig.class);

    @Bean(name = "notificacaoFastLaneExecutor")
    public Executor notificacaoFastLaneExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(200);
        executor.setThreadNamePrefix("notif-urgente-");
        executor.initialize();
        return executor;
    }

    @Bean
    public DispararNotificacaoFirebaseUseCase dispararNotificacaoFirebaseUseCase(
            NotificacaoRepositoryPort notificacaoRepository,
            UsuarioRepositoryPort usuarioRepository,
            EnviadorPushPort enviadorPush,
            EnviadorEmailPort enviadorEmail,
            @Qualifier("notificacaoFastLaneExecutor") Executor fastLaneExecutor) {
        return new DispararNotificacaoFirebaseUseCase(
                notificacaoRepository, usuarioRepository, enviadorPush, enviadorEmail, fastLaneExecutor);
    }

    @Bean
    public DespachanteNotificacaoUrgentePort despachanteNotificacaoUrgente(
            DispararNotificacaoFirebaseUseCase dispararUseCase) {
        return new AsyncDespachanteNotificacaoUrgente(dispararUseCase);
    }

    @Bean
    public GerenciarDispositivoUsuarioUseCase gerenciarDispositivoUsuarioUseCase(
            DispositivoUsuarioRepositoryPort dispositivoRepository) {
        return new GerenciarDispositivoUsuarioUseCase(dispositivoRepository);
    }

    @Bean
    @ConditionalOnProperty(name = "app.notificacoes.outbox-enabled", havingValue = "true", matchIfMissing = true)
    public OutboxNotificacoesScheduler outboxNotificacoesScheduler(
            DispararNotificacaoFirebaseUseCase dispararUseCase) {
        return new OutboxNotificacoesScheduler(dispararUseCase);
    }

    public static class AsyncDespachanteNotificacaoUrgente implements DespachanteNotificacaoUrgentePort {

        private final DispararNotificacaoFirebaseUseCase dispararUseCase;

        public AsyncDespachanteNotificacaoUrgente(DispararNotificacaoFirebaseUseCase dispararUseCase) {
            this.dispararUseCase = dispararUseCase;
        }

        @Override
        @Async("notificacaoFastLaneExecutor")
        public void despacharAssincrono(Long notificacaoId, Map<String, String> dadosExtras) {
            try {
                dispararUseCase.despacharPorId(notificacaoId, dadosExtras);
            } catch (Exception e) {
                log.warn("Erro no fura-fila assíncrono da notificação id={}: {}", notificacaoId, e.getMessage());
            }
        }
    }

    public static class OutboxNotificacoesScheduler {

        private final DispararNotificacaoFirebaseUseCase dispararUseCase;

        public OutboxNotificacoesScheduler(DispararNotificacaoFirebaseUseCase dispararUseCase) {
            this.dispararUseCase = dispararUseCase;
        }

        @Scheduled(
                fixedDelayString = "${app.notificacoes.outbox-interval-ms:${firebase.notificacoes.outbox-interval-ms:3600000}}",
                initialDelayString = "${app.notificacoes.outbox-initial-delay-ms:60000}"
        )
        public void processarFila() {
            try {
                int qtd = dispararUseCase.processarPendentes();
                if (qtd > 0) {
                    log.info("Fila horária de notificações: {} notificação(ões) processada(s).", qtd);
                }
            } catch (Exception e) {
                log.warn("Erro ao processar fila horária de notificações: {}", e.getMessage());
            }
        }
    }
}
