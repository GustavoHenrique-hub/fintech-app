package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;

import java.math.BigDecimal;

public class CriarCaixinhaUseCase {

    private final CaixinhaOrcamentoRepositoryPort repository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final CategoriaRepositoryPort categoriaRepository;

    public CriarCaixinhaUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                ContaFinanceiraRepositoryPort contaRepository,
                                CategoriaRepositoryPort categoriaRepository) {
        this.repository = repository;
        this.contaRepository = contaRepository;
        this.categoriaRepository = categoriaRepository;
    }

    /** Caixinha só de limite, sem débito automático. */
    public CaixinhaOrcamento executar(Long usuarioId, String usuarioCode,
                                      Long contaId, String contaCode,
                                      Long categoriaId, String categoriaCode,
                                      BigDecimal valorPlanejado, boolean recorrente,
                                      short mesReferencia, short anoReferencia) {
        return executar(usuarioId, usuarioCode, contaId, contaCode, categoriaId, categoriaCode,
                valorPlanejado, recorrente, mesReferencia, anoReferencia, false, null);
    }

    public CaixinhaOrcamento executar(Long usuarioId, String usuarioCode,
                                      Long contaId, String contaCode,
                                      Long categoriaId, String categoriaCode,
                                      BigDecimal valorPlanejado, boolean recorrente,
                                      short mesReferencia, short anoReferencia,
                                      boolean debitoAutomatico, Short diaDebito) {
        RegrasCaixinha.exigirContaDoUsuario(contaRepository, usuarioId, contaId, contaCode);
        Categoria categoria = RegrasCaixinha.exigirCategoriaDeDespesa(categoriaRepository, categoriaId, categoriaCode);
        RegrasCaixinha.exigirDebitoPermitido(categoria, debitoAutomatico);

        CaixinhaOrcamento caixinha = new CaixinhaOrcamento(usuarioId, usuarioCode, contaId, contaCode,
                categoriaId, categoriaCode, valorPlanejado, recorrente, mesReferencia, anoReferencia);
        caixinha.configurarDebito(debitoAutomatico, diaDebito);
        caixinha.validar();
        RegrasCaixinha.exigirSemConflito(repository, caixinha);
        return repository.salvar(caixinha);
    }
}
