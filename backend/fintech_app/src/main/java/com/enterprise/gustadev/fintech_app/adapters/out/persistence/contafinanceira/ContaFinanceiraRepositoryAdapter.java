package com.enterprise.gustadev.fintech_app.adapters.out.persistence.contafinanceira;

import com.enterprise.gustadev.fintech_app.adapters.out.persistence.shared.TravaPessimista;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import java.util.List;
import java.util.Optional;

@Component
@ConditionalOnProperty(name = "app.persistence.provider", havingValue = "jpa", matchIfMissing = true)
public class ContaFinanceiraRepositoryAdapter implements ContaFinanceiraRepositoryPort {

    private final ContaFinanceiraJpaRepository jpaRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public ContaFinanceiraRepositoryAdapter(ContaFinanceiraJpaRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public ContaFinanceira salvar(ContaFinanceira conta) {
        return jpaRepository.save(ContaFinanceiraEntity.fromDomain(conta)).toDomain();
    }

    @Override
    public List<ContaFinanceira> listarPorUsuario(Long usuarioId) {
        return jpaRepository.findByUsuarioId(usuarioId).stream().map(ContaFinanceiraEntity::toDomain).toList();
    }

    @Override
    public Optional<ContaFinanceira> buscarPorId(Long id) {
        // Dentro de caso de uso que altera saldo: SELECT ... FOR UPDATE (ver TravaPessimista).
        return jpaRepository.findById(id)
                .map(e -> TravaPessimista.travar(entityManager, e))
                .map(ContaFinanceiraEntity::toDomain);
    }

    @Override
    public Optional<ContaFinanceira> buscarPorIdECode(Long id, String code) {
        return jpaRepository.findByIdAndCode(id, code)
                .map(e -> TravaPessimista.travar(entityManager, e))
                .map(ContaFinanceiraEntity::toDomain);
    }

}
