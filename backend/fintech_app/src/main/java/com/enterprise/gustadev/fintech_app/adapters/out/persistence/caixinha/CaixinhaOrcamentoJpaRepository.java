package com.enterprise.gustadev.fintech_app.adapters.out.persistence.caixinha;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CaixinhaOrcamentoJpaRepository extends JpaRepository<CaixinhaOrcamentoEntity, Long> {

    Optional<CaixinhaOrcamentoEntity> findByIdAndCode(Long id, String code);

    List<CaixinhaOrcamentoEntity> findByUsuarioIdOrderByIdAsc(Long usuarioId);

    List<CaixinhaOrcamentoEntity> findByDebitoAutomaticoTrueAndAtivaTrueOrderByIdAsc();
}
