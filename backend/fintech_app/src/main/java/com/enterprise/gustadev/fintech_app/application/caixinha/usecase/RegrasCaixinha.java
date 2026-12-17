package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;

import java.util.Objects;

/** Validações compartilhadas por criar e atualizar caixinha. */
final class RegrasCaixinha {

    private RegrasCaixinha() {
    }

    /** A conta precisa ser do usuário (senão 404, para não confirmar IDs alheios) e estar ativa. */
    static ContaFinanceira exigirContaDoUsuario(ContaFinanceiraRepositoryPort contaRepository,
                                                Long usuarioId, Long contaId, String contaCode) {
        if (contaId == null || contaCode == null) {
            throw new CaixinhaInvalidaException("Conta é obrigatória");
        }
        ContaFinanceira conta = contaRepository.buscarPorIdECode(contaId, contaCode)
                .orElseThrow(RecursoNaoEncontradoException::new);
        if (!Objects.equals(conta.getUsuarioId(), usuarioId)) {
            throw new RecursoNaoEncontradoException();
        }
        if (!conta.isAtiva() || conta.getDeletedAt() != null) {
            throw new CaixinhaInvalidaException("A conta escolhida está inativa");
        }
        return conta;
    }

    /** Só categoria de despesa (GASTO ou AMBOS) pode ter caixinha. */
    static Categoria exigirCategoriaDeDespesa(CategoriaRepositoryPort categoriaRepository,
                                              Long categoriaId, String categoriaCode) {
        if (categoriaId == null || categoriaCode == null) {
            throw new CaixinhaInvalidaException("Categoria é obrigatória");
        }
        Categoria categoria = categoriaRepository.buscarPorIdECode(categoriaId, categoriaCode)
                .orElseThrow(() -> new CaixinhaInvalidaException("Categoria não encontrada"));
        if (categoria.isSistema()) {
            throw new CaixinhaInvalidaException("Essa categoria é interna e não pode ter caixinha");
        }
        if (categoria.getTipo() == TipoCategoria.RECEITA) {
            throw new CaixinhaInvalidaException("Caixinha só pode usar categoria de despesa");
        }
        return categoria;
    }

    /** Débito automático só em categoria de gasto fixo (RN-CX-01): gasto variável lançado sozinho seria inventado. */
    static void exigirDebitoPermitido(Categoria categoria, boolean debitoAutomatico) {
        if (debitoAutomatico && !categoria.isFixa()) {
            throw new CaixinhaInvalidaException(
                    "Débito automático só vale para gasto fixo. A categoria " + categoria.getNome()
                            + " é de gasto variável: a caixinha funciona como limite");
        }
    }

    /**
     * Na mesma conta e categoria cabe uma recorrente ativa e uma específica ativa por mês.
     * A específica do mês prevalece sobre a recorrente no cálculo.
     */
    static void exigirSemConflito(CaixinhaOrcamentoRepositoryPort repository, CaixinhaOrcamento nova) {
        if (!nova.isAtiva()) return;
        boolean conflito = repository.listarPorUsuario(nova.getUsuarioId()).stream()
                .filter(CaixinhaOrcamento::isAtiva)
                .filter(c -> !Objects.equals(c.getId(), nova.getId()))
                .filter(c -> c.mesmoOrcamentoQue(nova))
                .filter(c -> c.isRecorrente() == nova.isRecorrente())
                .anyMatch(c -> nova.isRecorrente() || c.inicioVigencia().equals(nova.inicioVigencia()));
        if (conflito) {
            throw new CaixinhaInvalidaException(nova.isRecorrente()
                    ? "Já existe uma caixinha recorrente ativa para essa categoria nessa conta"
                    : "Já existe uma caixinha ativa para essa categoria nessa conta nesse mês");
        }
    }
}
