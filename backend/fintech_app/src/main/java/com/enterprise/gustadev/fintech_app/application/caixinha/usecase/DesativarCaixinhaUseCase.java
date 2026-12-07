package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;

/** Exclusão lógica: a caixinha deixa de entrar no resumo, mas continua guardada. */
public class DesativarCaixinhaUseCase {

    private final CaixinhaOrcamentoRepositoryPort repository;

    public DesativarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository) {
        this.repository = repository;
    }

    public void executar(Long usuarioId, Long id, String code) {
        CaixinhaOrcamento caixinha = BuscarCaixinhaDoUsuario.exigir(repository, usuarioId, id, code);
        if (!caixinha.isAtiva()) return;
        caixinha.desativar();
        repository.salvar(caixinha);
    }
}
