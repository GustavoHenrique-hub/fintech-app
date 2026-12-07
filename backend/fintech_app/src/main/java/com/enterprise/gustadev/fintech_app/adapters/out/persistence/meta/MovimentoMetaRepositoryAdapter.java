package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class MovimentoMetaRepositoryAdapter implements MovimentoMetaRepositoryPort {

    private final MovimentoMetaJpaRepository jpaRepository;

    public MovimentoMetaRepositoryAdapter(MovimentoMetaJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public MovimentoMeta salvar(MovimentoMeta movimento) {
        return jpaRepository.save(MovimentoMetaEntity.fromDomain(movimento)).toDomain();
    }

    @Override
    public Optional<MovimentoMeta> buscarPorIdECode(Long id, String code) {
        return jpaRepository.findByIdAndCode(id, code).map(MovimentoMetaEntity::toDomain);
    }

    @Override
    public List<MovimentoMeta> listarPorMeta(Long metaId) {
        return jpaRepository.findByMetaIdOrderByIdAsc(metaId).stream().map(MovimentoMetaEntity::toDomain).toList();
    }
}
