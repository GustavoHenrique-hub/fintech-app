package com.enterprise.gustadev.fintech_app.adapters.out.firebase;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Implementação em memória usada apenas quando {@code app.persistence.provider=jpa}
 * (ex.: testes H2), mantendo o contrato de dispositivos funcional sem exigir nova tabela SQL.
 */
@Repository
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class DispositivoUsuarioInMemoryAdapter implements DispositivoUsuarioRepositoryPort {

    private final AtomicLong seq = new AtomicLong(1);
    private final ConcurrentHashMap<Long, DispositivoUsuario> store = new ConcurrentHashMap<>();

    @Override
    public DispositivoUsuario salvar(DispositivoUsuario d) {
        if (d.getId() == null) {
            d.setId(seq.getAndIncrement());
        }
        d.setAtualizadoEm(OffsetDateTime.now());
        store.put(d.getId(), d);
        return d;
    }

    @Override
    public List<DispositivoUsuario> listarAtivosPorUsuario(Long usuarioId) {
        if (usuarioId == null) return List.of();
        return store.values().stream()
                .filter(d -> usuarioId.equals(d.getUsuarioId()) && d.isAtivo())
                .toList();
    }

    @Override
    public Optional<DispositivoUsuario> buscarPorToken(String fcmToken) {
        if (fcmToken == null) return Optional.empty();
        return store.values().stream()
                .filter(d -> fcmToken.equals(d.getFcmToken()))
                .findFirst();
    }

    @Override
    public void desativarPorToken(String fcmToken) {
        buscarPorToken(fcmToken).ifPresent(d -> {
            d.setAtivo(false);
            salvar(d);
        });
    }
}
