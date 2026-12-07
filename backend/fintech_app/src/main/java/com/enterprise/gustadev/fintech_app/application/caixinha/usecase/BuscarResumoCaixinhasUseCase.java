package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CalculadoraCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;

import java.time.Clock;
import java.time.DateTimeException;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Resumo das caixinhas de um mês: quanto foi planejado, gasto e ainda reservado em cada
 * uma, e o Saldo Livre das contas depois de descontar as reservas.
 *
 * <p>Sem conta informada, considera todas as contas ativas do usuário; com conta, só ela
 * (e só as caixinhas ligadas a ela).
 */
public class BuscarResumoCaixinhasUseCase {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final CaixinhaOrcamentoRepositoryPort repository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final TransacaoRepositoryPort transacaoRepository;
    private final CategoriaRepositoryPort categoriaRepository;
    private final Clock clock;

    public BuscarResumoCaixinhasUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                        ContaFinanceiraRepositoryPort contaRepository,
                                        TransacaoRepositoryPort transacaoRepository,
                                        CategoriaRepositoryPort categoriaRepository) {
        this(repository, contaRepository, transacaoRepository, categoriaRepository, Clock.system(FUSO));
    }

    public BuscarResumoCaixinhasUseCase(CaixinhaOrcamentoRepositoryPort repository,
                                        ContaFinanceiraRepositoryPort contaRepository,
                                        TransacaoRepositoryPort transacaoRepository,
                                        CategoriaRepositoryPort categoriaRepository,
                                        Clock clock) {
        this.repository = repository;
        this.contaRepository = contaRepository;
        this.transacaoRepository = transacaoRepository;
        this.categoriaRepository = categoriaRepository;
        this.clock = clock;
    }

    public ResumoCaixinhas executar(Long usuarioId, int mes, int ano, Long contaId, String contaCode) {
        YearMonth periodo;
        try {
            periodo = YearMonth.of(ano, mes);
        } catch (DateTimeException e) {
            throw new CaixinhaInvalidaException("Mês/ano inválido");
        }

        List<ContaFinanceira> contas = contasConsideradas(usuarioId, contaId, contaCode);
        List<CaixinhaOrcamento> caixinhas = repository.listarPorUsuario(usuarioId);
        List<Transacao> transacoes = transacaoRepository.listarPorUsuarioNoPeriodoComCategoriaEConta(
                usuarioId, periodo.atDay(1), periodo.atEndOfMonth());

        Map<Long, Categoria> categorias = new HashMap<>();
        CalculadoraCaixinhas.selecionarVigentes(caixinhas, periodo).forEach(c ->
                categorias.computeIfAbsent(c.getCategoriaId(),
                        id -> categoriaRepository.buscarPorId(id).orElse(null)));

        return CalculadoraCaixinhas.calcular(periodo, YearMonth.now(clock), caixinhas, transacoes, contas, categorias);
    }

    private List<ContaFinanceira> contasConsideradas(Long usuarioId, Long contaId, String contaCode) {
        if (contaId != null) {
            ContaFinanceira conta = contaRepository.buscarPorIdECode(contaId, contaCode)
                    .orElseThrow(RecursoNaoEncontradoException::new);
            if (!Objects.equals(conta.getUsuarioId(), usuarioId)) throw new RecursoNaoEncontradoException();
            return List.of(conta);
        }
        return contaRepository.listarPorUsuario(usuarioId).stream()
                .filter(c -> c.isAtiva() && c.getDeletedAt() == null)
                .toList();
    }
}
