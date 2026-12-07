package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;

import java.util.Objects;

/** Caixinha de outro usuário responde como inexistente (404), igual ao resto da API. */
final class BuscarCaixinhaDoUsuario {

    private BuscarCaixinhaDoUsuario() {
    }

    static CaixinhaOrcamento exigir(CaixinhaOrcamentoRepositoryPort repository,
                                    Long usuarioId, Long id, String code) {
        if (id == null || code == null) throw new RecursoNaoEncontradoException();
        CaixinhaOrcamento caixinha = repository.buscarPorIdECode(id, code)
                .orElseThrow(RecursoNaoEncontradoException::new);
        if (!Objects.equals(caixinha.getUsuarioId(), usuarioId)) {
            throw new RecursoNaoEncontradoException();
        }
        return caixinha;
    }
}
