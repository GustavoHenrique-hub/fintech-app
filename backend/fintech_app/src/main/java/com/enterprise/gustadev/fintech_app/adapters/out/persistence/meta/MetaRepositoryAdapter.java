package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import com.enterprise.gustadev.fintech_app.adapters.out.persistence.shared.TravaPessimista;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class MetaRepositoryAdapter implements MetaRepositoryPort {

    private final MetaJpaRepository jpaRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public MetaRepositoryAdapter(MetaJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public Meta salvar(Meta meta) {
        return jpaRepository.save(MetaEntity.fromDomain(meta)).toDomain();
    }

    @Override
    public Optional<Meta> buscarPorIdECode(Long id, String code) {
        return jpaRepository.findByIdAndCode(id, code)
                .map(e -> TravaPessimista.travar(entityManager, e))
                .map(MetaEntity::toDomain);
    }

    @Override
    public List<Meta> listarPorUsuario(Long usuarioId) {
        return jpaRepository.findByUsuarioIdOrderByIdAsc(usuarioId).stream().map(MetaEntity::toDomain).toList();
    }

    @Override
    public List<Meta> listarAbertas() {
        return jpaRepository.findByStatusInOrderByIdAsc(List.of(StatusMeta.ATIVA, StatusMeta.PAUSADA))
                .stream().map(MetaEntity::toDomain).toList();
    }
}
