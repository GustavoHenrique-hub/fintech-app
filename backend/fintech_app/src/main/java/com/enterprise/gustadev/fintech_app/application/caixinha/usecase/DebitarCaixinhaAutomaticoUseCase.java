package com.enterprise.gustadev.fintech_app.application.caixinha.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.NotificacoesMeta;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CalculadoraCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.VinculoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Objects;

/**
 * Débito automático do gasto fixo (RN-CX-01 a RN-CX-06), chamado pela rotina da meia-noite para
 * cada caixinha com o débito ligado. Cada caixinha roda na sua transação de banco.
 */
public class DebitarCaixinhaAutomaticoUseCase {

    public enum Resultado {
        /** Não era dia, já tinha sido tratada no mês, ou a caixinha não vale mais. */
        NADA_A_FAZER,
        /** O gasto do mês já apareceu: nada lançado. */
        JA_LANCADO,
        /** Gasto lançado pela rotina. */
        LANCADO,
        /** Parte do valor já apareceu: avisa em vez de completar (RN-CX-03). */
        PARCIAL,
        /** Há lançamento pendente de revisão que cobriria o valor (RN-CX-04). */
        PENDENTE_REVISAO
    }

    private final CaixinhaOrcamentoRepositoryPort caixinhaRepository;
    private final CategoriaRepositoryPort categoriaRepository;
    private final ContaFinanceiraRepositoryPort contaRepository;
    private final TransacaoRepositoryPort transacaoRepository;
    private final NotificacoesMeta notificacoes;

    public DebitarCaixinhaAutomaticoUseCase(CaixinhaOrcamentoRepositoryPort caixinhaRepository,
                                            CategoriaRepositoryPort categoriaRepository,
                                            ContaFinanceiraRepositoryPort contaRepository,
                                            TransacaoRepositoryPort transacaoRepository,
                                            NotificacoesMeta notificacoes) {
        this.caixinhaRepository = caixinhaRepository;
        this.categoriaRepository = categoriaRepository;
        this.contaRepository = contaRepository;
        this.transacaoRepository = transacaoRepository;
        this.notificacoes = notificacoes;
    }

    @Transactional
    public Resultado processar(Long caixinhaId, String caixinhaCode, LocalDate hoje) {
        CaixinhaOrcamento caixinha = caixinhaRepository.buscarPorIdECode(caixinhaId, caixinhaCode).orElse(null);
        if (caixinha == null || !caixinha.debitoPendenteEm(hoje)) return Resultado.NADA_A_FAZER;
        YearMonth competencia = YearMonth.from(hoje);

        // Para a mesma conta e categoria vale uma caixinha só no mês (a específica ganha da recorrente).
        boolean vigente = CalculadoraCaixinhas.selecionarVigentes(
                        caixinhaRepository.listarPorUsuario(caixinha.getUsuarioId()), competencia).stream()
                .anyMatch(c -> Objects.equals(c.getId(), caixinha.getId()));
        Categoria categoria = categoriaRepository.buscarPorId(caixinha.getCategoriaId()).orElse(null);
        ContaFinanceira conta = contaRepository.buscarPorId(caixinha.getContaId()).orElse(null);
        if (!vigente || categoria == null || !categoria.isFixa() || conta == null
                || !conta.isAtiva() || conta.getDeletedAt() != null) {
            return marcar(caixinha, competencia, Resultado.NADA_A_FAZER);
        }

        BigDecimal efetivado = BigDecimal.ZERO;
        BigDecimal pendente = BigDecimal.ZERO;
        List<Transacao> doMes = transacaoRepository.listarPorUsuarioNoPeriodoComCategoriaEConta(
                caixinha.getUsuarioId(), competencia.atDay(1), competencia.atEndOfMonth());
        for (Transacao t : doMes) {
            if (t.getConta() == null || !Objects.equals(t.getConta().getId(), caixinha.getContaId())) continue;
            if (!Objects.equals(t.getCategoriaId(), caixinha.getCategoriaId())) continue;
            BigDecimal valor = CalculadoraCaixinhas.valorDespesa(t);
            if (CalculadoraCaixinhas.isEfetivada(t)) efetivado = efetivado.add(valor);
            else if (CalculadoraCaixinhas.isPendente(t)) pendente = pendente.add(valor);
        }

        BigDecimal planejado = caixinha.getValorPlanejado();
        String nome = categoria.getNome();
        if (efetivado.compareTo(planejado) >= 0) {
            return marcar(caixinha, competencia, Resultado.JA_LANCADO);
        }
        if (efetivado.add(pendente).compareTo(planejado) >= 0) {
            notificacoes.caixinha(caixinha.getUsuarioId(), caixinha.getUsuarioCode(), "CAIXINHA_DEBITO_PENDENTE_REVISAO",
                    nome + ": tem lançamento esperando revisão",
                    "Encontramos o gasto de " + nome + " num extrato ainda não revisado. Revise para ele contar no mês.",
                    caixinha.getId(), caixinha.getCode(), competencia, planejado);
            return marcar(caixinha, competencia, Resultado.PENDENTE_REVISAO);
        }
        if (efetivado.signum() > 0) {
            notificacoes.caixinha(caixinha.getUsuarioId(), caixinha.getUsuarioCode(), "CAIXINHA_DEBITO_PARCIAL",
                    nome + ": falta lançar algo?",
                    "Encontramos " + NotificacoesMeta.reais(efetivado) + " de " + NotificacoesMeta.reais(planejado)
                            + " este mês. Não completamos a diferença sozinhos.",
                    caixinha.getId(), caixinha.getCode(), competencia, efetivado);
            return marcar(caixinha, competencia, Resultado.PARCIAL);
        }

        // Gasto fixo é lançado mesmo que o saldo fique negativo: a despesa existe de qualquer jeito (RN-CX-06).
        BigDecimal valor = categoria.getTipo() == TipoCategoria.AMBOS ? planejado.negate() : planejado;
        Transacao t = new Transacao(conta, valor, hoje, categoria.getId(), categoria.getCode(), OrigemTransacao.sistema);
        t.setCategoriaTipo(categoria.getTipo());
        t.setDescricao("Débito automático · " + nome);
        t.setStatusRevisao(StatusRevisaoTransacao.CONFIRMADA);
        t.setVinculo(VinculoTransacao.CAIXINHA_DEBITO_AUTO);
        t.setVinculoId(caixinha.getId());
        t.setVinculoCode(caixinha.getCode());
        t.validar();
        transacaoRepository.salvar(t);
        conta.aplicarTransacao(TipoTransacao.GASTO, planejado);
        contaRepository.salvar(conta);

        notificacoes.caixinha(caixinha.getUsuarioId(), caixinha.getUsuarioCode(), "CAIXINHA_DEBITO_AUTOMATICO",
                "Lançamos " + nome + ": " + NotificacoesMeta.reais(planejado),
                "Não encontramos esse gasto este mês na conta da caixinha, então lançamos automaticamente.",
                caixinha.getId(), caixinha.getCode(), competencia, planejado);
        if (conta.getSaldoAtual() != null && conta.getSaldoAtual().signum() < 0) {
            notificacoes.caixinha(caixinha.getUsuarioId(), caixinha.getUsuarioCode(), "CAIXINHA_SALDO_NEGATIVO",
                    "Seu saldo ficou negativo",
                    "Depois do débito de " + nome + ", o saldo da conta é " + NotificacoesMeta.reais(conta.getSaldoAtual()) + ".",
                    caixinha.getId(), caixinha.getCode(), competencia, conta.getSaldoAtual());
        }
        return marcar(caixinha, competencia, Resultado.LANCADO);
    }

    private Resultado marcar(CaixinhaOrcamento caixinha, YearMonth competencia, Resultado resultado) {
        caixinha.marcarDebitoProcessado(competencia);
        caixinhaRepository.salvar(caixinha);
        return resultado;
    }
}
