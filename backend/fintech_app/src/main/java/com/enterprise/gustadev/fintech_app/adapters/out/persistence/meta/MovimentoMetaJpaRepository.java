package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MovimentoMetaJpaRepository extends JpaRepository<MovimentoMetaEntity, Long> {
    Optional<MovimentoMetaEntity> findByIdAndCode(Long id, String code);
    List<MovimentoMetaEntity> findByMetaIdOrderByIdAsc(Long metaId);
}
