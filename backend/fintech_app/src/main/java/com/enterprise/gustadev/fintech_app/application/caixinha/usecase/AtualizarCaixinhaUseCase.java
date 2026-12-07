package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;

import java.math.BigDecimal;

public class AtualizarCaixinhaUseCase {

    private final CaixinhaOrcamentoRepositoryPort repository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final CategoriaRepositoryPort categoriaRepository;

    public AtualizarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                    ContaFinanceiraRepositoryPort contaRepository,
                                    CategoriaRepositoryPort categoriaRepository) {
        this.repository = repository;
        this.contaRepository = contaRepository;
        this.categoriaRepository = categoriaRepository;
    }

    public CaixinhaOrcamento executar(Long usuarioId, Long id, String code,
                                      Long contaId, String contaCode,
                                      Long categoriaId, String categoriaCode,
                                      BigDecimal valorPlanejado, boolean recorrente,
                                      short mesReferencia, short anoReferencia, boolean ativa) {
        CaixinhaOrcamento caixinha = BuscarCaixinhaDoUsuario.exigir(repository, usuarioId, id, code);
        RegrasCaixinha.exigirContaDoUsuario(contaRepository, usuarioId, contaId, contaCode);
        RegrasCaixinha.exigirCategoriaDeDespesa(categoriaRepository, categoriaId, categoriaCode);

        caixinha.atualizar(contaId, contaCode, categoriaId, categoriaCode, valorPlanejado,
                recorrente, mesReferencia, anoReferencia, ativa);
        caixinha.validar();
        RegrasCaixinha.exigirSemConflito(repository, caixinha);
        return repository.salvar(caixinha);
    }
}
