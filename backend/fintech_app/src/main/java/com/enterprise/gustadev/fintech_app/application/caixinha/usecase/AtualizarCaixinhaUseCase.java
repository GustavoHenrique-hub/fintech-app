package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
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

    /** Atualiza mantendo a caixinha só como limite, sem débito automático. */
    public CaixinhaOrcamento executar(Long usuarioId, Long id, String code,
                                      Long contaId, String contaCode,
                                      Long categoriaId, String categoriaCode,
                                      BigDecimal valorPlanejado, boolean recorrente,
                                      short mesReferencia, short anoReferencia, boolean ativa) {
        return executar(usuarioId, id, code, contaId, contaCode, categoriaId, categoriaCode,
                valorPlanejado, recorrente, mesReferencia, anoReferencia, ativa, false, null);
    }

    public CaixinhaOrcamento executar(Long usuarioId, Long id, String code,
                                      Long contaId, String contaCode,
                                      Long categoriaId, String categoriaCode,
                                      BigDecimal valorPlanejado, boolean recorrente,
                                      short mesReferencia, short anoReferencia, boolean ativa,
                                      boolean debitoAutomatico, Short diaDebito) {
        CaixinhaOrcamento caixinha = BuscarCaixinhaDoUsuario.exigir(repository, usuarioId, id, code);
        RegrasCaixinha.exigirContaDoUsuario(contaRepository, usuarioId, contaId, contaCode);
        Categoria categoria = RegrasCaixinha.exigirCategoriaDeDespesa(categoriaRepository, categoriaId, categoriaCode);
        RegrasCaixinha.exigirDebitoPermitido(categoria, debitoAutomatico);

        caixinha.atualizar(contaId, contaCode, categoriaId, categoriaCode, valorPlanejado,
                recorrente, mesReferencia, anoReferencia, ativa);
        caixinha.configurarDebito(debitoAutomatico, diaDebito);
        caixinha.validar();
        RegrasCaixinha.exigirSemConflito(repository, caixinha);
        return repository.salvar(caixinha);
    }
}
