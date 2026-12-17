package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;

import java.util.Comparator;
import java.util.List;

public class ListarCaixinhasUseCase {

    private final CaixinhaOrcamentoRepositoryPort repository;

    public ListarCaixinhasUseCase(CaixinhaOrcamentoRepositoryPort repository) {
        this.repository = repository;
    }

    public List<CaixinhaOrcamento> executar(Long usuarioId, boolean incluirInativas) {
        return repository.listarPorUsuario(usuarioId).stream()
                .filter(c -> incluirInativas || c.isAtiva())
                .sorted(Comparator.comparing(CaixinhaOrcamento::isAtiva).reversed()
                        .thenComparing(CaixinhaOrcamento::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }
}
