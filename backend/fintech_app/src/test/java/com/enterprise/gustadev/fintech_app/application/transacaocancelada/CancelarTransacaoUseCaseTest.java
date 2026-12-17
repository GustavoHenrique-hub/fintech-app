package com.enterprise.gustadev.fintech_app.application.transacaocancelada;

import com.enterprise.gustadev.fintech_app.application.transacaocancelada.usecase.CancelarTransacaoUseCase;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.model.MotivoCancelamento;
import com.enterprise.gustadev.fintech_app.domain.motivocancelamento.port.MotivoCancelamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanceladoPor;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemPermitidaCancelamento;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.exception.TransacaoCanceladaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.model.TransacaoCancelada;
import com.enterprise.gustadev.fintech_app.domain.transacaocancelada.port.TransacaoCanceladaRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class CancelarTransacaoUseCaseTest {

    @Mock private TransacaoCanceladaRepositoryPort repository;
    @Mock private TransacaoRepositoryPort transacaoRepository;
    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private MotivoCancelamentoRepositoryPort motivoRepository;

    private CancelarTransacaoUseCase useCase;
    private ContaFinanceira conta;

    @BeforeEach
    void setUp() {
        useCase = new CancelarTransacaoUseCase(repository, transacaoRepository, contaRepository, motivoRepository);
        conta = new ContaFinanceira(2L, 1L, "USER01", TipoConta.corrente, 10L, "BNK001",
                new BigDecimal("200.00"), new BigDecimal("200.00"),
                false, true, OffsetDateTime.now(), null, "N", null);
        when(repository.buscarPorTransacao(10L)).thenReturn(Optional.empty());
        when(repository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));
        when(motivoRepository.buscarPorId(3L)).thenReturn(Optional.of(
                new MotivoCancelamento(3L, "Lançamento duplicado", OrigemPermitidaCancelamento.todos, true, null)));
        when(contaRepository.buscarPorId(2L)).thenReturn(Optional.of(conta));
    }

    private Transacao transacao(String indEstorno, StatusRevisaoTransacao status, OffsetDateTime estornadoAt) {
        Transacao t = new Transacao(10L, new ContaFinanceira(2L, "C1"), indEstorno, "Mercado",
                new BigDecimal("50.00"), LocalDate.now(), 5L, "CAT001", null, OrigemTransacao.manual,
                status, null, false, null, null, 1, OffsetDateTime.now(), null, estornadoAt);
        t.setCategoriaTipo(TipoCategoria.GASTO);
        return t;
    }

    private TransacaoCancelada pedido() {
        return new TransacaoCancelada(10L, null, 3L, null, CanceladoPor.usuario,
                new BigDecimal("50.00"), "duplicado", "10.0.0.1");
    }

    @Test
    void cancelarGastoConfirmado_devolveOValorAoSaldo_eArquiva() {
        Transacao t = transacao("N", StatusRevisaoTransacao.CONFIRMADA, null);
        when(transacaoRepository.buscarPorId(10L)).thenReturn(Optional.of(t));

        useCase.executar(pedido());

        assertThat(conta.getSaldoAtual()).isEqualByComparingTo("250.00");
        assertThat(t.getStatusRevisao()).isEqualTo(StatusRevisaoTransacao.ARQUIVADA);
        verify(contaRepository).salvar(conta);
    }

    @Test
    void cancelarTransacaoJaEstornada_eRecusado_semMexerNoSaldo() {
        when(transacaoRepository.buscarPorId(10L))
                .thenReturn(Optional.of(transacao("N", StatusRevisaoTransacao.CONFIRMADA, OffsetDateTime.now())));

        assertThatThrownBy(() -> useCase.executar(pedido()))
                .isInstanceOf(TransacaoCanceladaInvalidaException.class);
        verify(contaRepository, never()).salvar(any());
        verify(repository, never()).salvar(any());
    }

    @Test
    void cancelarLinhaDeEstorno_eRecusado() {
        when(transacaoRepository.buscarPorId(10L))
                .thenReturn(Optional.of(transacao("S", StatusRevisaoTransacao.CONFIRMADA, null)));

        assertThatThrownBy(() -> useCase.executar(pedido()))
                .isInstanceOf(TransacaoCanceladaInvalidaException.class);
        verify(contaRepository, never()).salvar(any());
    }

    @Test
    void cancelarDuasVezes_naSegundaEhRecusado() {
        when(transacaoRepository.buscarPorId(10L))
                .thenReturn(Optional.of(transacao("N", StatusRevisaoTransacao.ARQUIVADA, null)));

        assertThatThrownBy(() -> useCase.executar(pedido()))
                .isInstanceOf(TransacaoCanceladaInvalidaException.class);
        verify(contaRepository, never()).salvar(any());
    }

    @Test
    void cancelarLancamentoPendente_naoMexeNoSaldo() {
        Transacao pendente = transacao("N", StatusRevisaoTransacao.PENDENTE_REVISAO, null);
        pendente.setSaldoAplicado(false);
        when(transacaoRepository.buscarPorId(10L)).thenReturn(Optional.of(pendente));

        useCase.executar(pedido());

        assertThat(conta.getSaldoAtual()).isEqualByComparingTo("200.00");
        verify(contaRepository, never()).salvar(any());
        assertThat(pendente.getStatusRevisao()).isEqualTo(StatusRevisaoTransacao.ARQUIVADA);
    }

    @Test
    void cancelamentoJaRegistrado_devolveOExistente_semReverterDeNovo() {
        TransacaoCancelada existente = pedido();
        when(repository.buscarPorTransacao(10L)).thenReturn(Optional.of(existente));

        assertThat(useCase.executar(pedido())).isSameAs(existente);
        verify(contaRepository, never()).salvar(any());
    }
}
