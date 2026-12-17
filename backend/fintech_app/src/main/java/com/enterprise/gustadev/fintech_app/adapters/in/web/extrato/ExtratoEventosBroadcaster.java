package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.ExtratoResponseDTO;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Hub Server-Sent Events (SSE) para atualizações em tempo real dos extratos de cada usuário.
 *
 * <p>Elimina a necessidade de polling periódico (ex.: a cada 4 segundos) no web e no mobile:
 * qualquer mudança de status vinda do app, Telegram, WhatsApp ou N8N (upload, validando,
 * na_fila, extraindo, classificando, pendente_revisao, concluido, erro_*, cancelado) é
 * empurrada instantaneamente apenas para as sessões ativas do dono do extrato.
 */
@Component
public class ExtratoEventosBroadcaster {

    private static final Logger log = LoggerFactory.getLogger(ExtratoEventosBroadcaster.class);
    private static final long HEARTBEAT_INTERVAL_SECONDS = 25L;

    public record ExtratoEventoDTO(
            String tipo,
            String origem,
            ExtratoResponseDTO extrato,
            OffsetDateTime emitidoEm
    ) {
    }

    private final Map<Long, CopyOnWriteArrayList<SseEmitter>> conexoesPorUsuario = new ConcurrentHashMap<>();
    private final ScheduledExecutorService heartbeatScheduler;

    public ExtratoEventosBroadcaster() {
        this(true);
    }

    ExtratoEventosBroadcaster(boolean iniciarHeartbeat) {
        if (iniciarHeartbeat) {
            this.heartbeatScheduler = Executors.newSingleThreadScheduledExecutor(r -> {
                Thread t = new Thread(r, "extrato-sse-heartbeat");
                t.setDaemon(true);
                return t;
            });
            this.heartbeatScheduler.scheduleAtFixedRate(
                    this::enviarHeartbeats,
                    HEARTBEAT_INTERVAL_SECONDS,
                    HEARTBEAT_INTERVAL_SECONDS,
                    TimeUnit.SECONDS
            );
        } else {
            this.heartbeatScheduler = null;
        }
    }

    public SseEmitter conectar(Long usuarioId) {
        // Timeout 0L mantém a conexão aberta enquanto o cliente estiver ativo;
        // conexões mortas são limpas automaticamente pelo heartbeat periódico.
        SseEmitter emitter = new SseEmitter(0L);
        CopyOnWriteArrayList<SseEmitter> lista = conexoesPorUsuario.computeIfAbsent(
                usuarioId, ignored -> new CopyOnWriteArrayList<>());
        lista.add(emitter);

        Runnable limpar = () -> removerEmitter(usuarioId, emitter);
        emitter.onCompletion(limpar);
        emitter.onTimeout(() -> {
            limpar.run();
            emitter.complete();
        });
        emitter.onError(ex -> limpar.run());

        try {
            emitter.send(SseEmitter.event()
                    .name("conectado")
                    .data(Map.of("conectado", true, "usuarioId", usuarioId), MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            removerEmitter(usuarioId, emitter);
        }

        return emitter;
    }

    public void publicarAtualizacao(ExtratoResponseDTO extrato, String origem) {
        if (extrato == null || extrato.usuarioId() == null) {
            return;
        }
        ExtratoEventoDTO evento = new ExtratoEventoDTO(
                "extrato_atualizado",
                origem != null && !origem.isBlank() ? origem : "sistema",
                extrato,
                OffsetDateTime.now()
        );
        enviarParaUsuario(extrato.usuarioId(), "extrato_atualizado", evento);
    }

    public void publicarRemocao(ExtratoResponseDTO extrato) {
        if (extrato == null || extrato.usuarioId() == null) {
            return;
        }
        ExtratoEventoDTO evento = new ExtratoEventoDTO(
                "extrato_removido",
                "app",
                extrato,
                OffsetDateTime.now()
        );
        enviarParaUsuario(extrato.usuarioId(), "extrato_removido", evento);
    }

    public int totalConexoes(Long usuarioId) {
        List<SseEmitter> lista = conexoesPorUsuario.get(usuarioId);
        return lista != null ? lista.size() : 0;
    }

    private void enviarParaUsuario(Long usuarioId, String nomeEvento, Object payload) {
        CopyOnWriteArrayList<SseEmitter> lista = conexoesPorUsuario.get(usuarioId);
        if (lista == null || lista.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : lista) {
            try {
                emitter.send(SseEmitter.event()
                        .name(nomeEvento)
                        .data(payload, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException ex) {
                log.debug("Removendo conexão SSE encerrada para usuário {}: {}", usuarioId, ex.getMessage());
                removerEmitter(usuarioId, emitter);
            }
        }
    }

    private void enviarHeartbeats() {
        for (Map.Entry<Long, CopyOnWriteArrayList<SseEmitter>> entry : conexoesPorUsuario.entrySet()) {
            Long usuarioId = entry.getKey();
            for (SseEmitter emitter : entry.getValue()) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException ex) {
                    removerEmitter(usuarioId, emitter);
                }
            }
        }
    }

    private void removerEmitter(Long usuarioId, SseEmitter emitter) {
        conexoesPorUsuario.computeIfPresent(usuarioId, (id, lista) -> {
            lista.remove(emitter);
            return lista.isEmpty() ? null : lista;
        });
    }

    @PreDestroy
    public void encerrar() {
        if (heartbeatScheduler != null) {
            heartbeatScheduler.shutdownNow();
        }
        for (CopyOnWriteArrayList<SseEmitter> lista : conexoesPorUsuario.values()) {
            for (SseEmitter emitter : lista) {
                try {
                    emitter.complete();
                } catch (Exception ignored) {
                }
            }
        }
        conexoesPorUsuario.clear();
    }
}
