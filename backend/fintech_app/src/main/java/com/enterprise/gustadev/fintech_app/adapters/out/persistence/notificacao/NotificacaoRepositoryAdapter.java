package com.enterprise.gustadev.fintech_app.adapters.out.persistence.notificacao;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import org.springframework.stereotype.Component;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import java.util.List;
import java.util.Optional;

@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class NotificacaoRepositoryAdapter implements NotificacaoRepositoryPort {

    private final NotificacaoJpaRepository jpaRepository;

    public NotificacaoRepositoryAdapter(NotificacaoJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Notificacao salvar(Notificacao notificacao) {
        return jpaRepository.save(NotificacaoEntity.fromDomain(notificacao)).toDomain();
    }

    @Override
    public List<Notificacao> listarPorUsuario(Long usuarioId) {
        return jpaRepository.findByUsuarioId(usuarioId).stream()
                .map(NotificacaoEntity::toDomain).toList();
    }

    @Override
    public List<Notificacao> listarNaoEnviadas() {
        return jpaRepository.findByEnviadaFalseOrderByPrioridadeDescCriadoEmAsc().stream()
                .map(NotificacaoEntity::toDomain).toList();
    }

    @Override
    public List<Notificacao> listarPendentesParaEnvio(short maxTentativas) {
        return jpaRepository.findByEnviadaFalseAndTentativasLessThanOrderByPrioridadeDescCriadoEmAsc(maxTentativas)
                .stream()
                .map(NotificacaoEntity::toDomain).toList();
    }

    @Override
    public Optional<Notificacao> buscarPorId(Long id) {
        return jpaRepository.findById(id).map(NotificacaoEntity::toDomain);
    }
}
