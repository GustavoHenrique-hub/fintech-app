package com.enterprise.gustadev.fintech_app.adapters.out.persistence.caixinha;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class CaixinhaOrcamentoRepositoryAdapter implements CaixinhaOrcamentoRepositoryPort {

    private final CaixinhaOrcamentoJpaRepository jpaRepository;

    public CaixinhaOrcamentoRepositoryAdapter(CaixinhaOrcamentoJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public CaixinhaOrcamento salvar(CaixinhaOrcamento caixinha) {
        return jpaRepository.save(CaixinhaOrcamentoEntity.fromDomain(caixinha)).toDomain();
    }

    @Override
    public Optional<CaixinhaOrcamento> buscarPorIdECode(Long id, String code) {
        return jpaRepository.findByIdAndCode(id, code).map(CaixinhaOrcamentoEntity::toDomain);
    }

    @Override
    public List<CaixinhaOrcamento> listarPorUsuario(Long usuarioId) {
        return jpaRepository.findByUsuarioIdOrderByIdAsc(usuarioId).stream()
                .map(CaixinhaOrcamentoEntity::toDomain).toList();
    }

    @Override
    public List<CaixinhaOrcamento> listarComDebitoAutomatico() {
        return jpaRepository.findByDebitoAutomaticoTrueAndAtivaTrueOrderByIdAsc().stream()
                .map(CaixinhaOrcamentoEntity::toDomain).toList();
    }
}
