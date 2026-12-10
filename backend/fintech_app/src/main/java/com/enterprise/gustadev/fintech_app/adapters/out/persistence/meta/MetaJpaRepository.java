package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MetaJpaRepository extends JpaRepository<MetaEntity, Long> {
    Optional<MetaEntity> findByIdAndCode(Long id, String code);
    List<MetaEntity> findByUsuarioIdOrderByIdAsc(Long usuarioId);
    List<MetaEntity> findByStatusInOrderByIdAsc(Collection<StatusMeta> status);
}
