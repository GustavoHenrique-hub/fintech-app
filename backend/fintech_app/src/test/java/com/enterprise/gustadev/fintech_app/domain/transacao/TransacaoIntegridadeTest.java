package com.enterprise.gustadev.fintech_app.domain.transacao;

import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.exception.TransacaoInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TransacaoIntegridadeTest {

    private Transacao transacao(BigDecimal valor, StatusRevisaoTransacao status) {
        return new Transacao(10L, new ContaFinanceira(2L, "C1"), "N", "desc", valor,
                LocalDate.now(), 5L, "CAT001", null, OrigemTransacao.manual,
                status, null, false, null, null, 1, OffsetDateTime.now(), null, null);
    }

    @Test
    void transacaoCancelada_naoPodeSerEstornada() {
        Transacao cancelada = transacao(new BigDecimal("10.00"), StatusRevisaoTransacao.ARQUIVADA);

        assertThatThrownBy(cancelada::criarEstorno).isInstanceOf(TransacaoInvalidaException.class);
    }

    @Test
    void estornoDuplo_eRecusado() {
        Transacao t = transacao(new BigDecimal("10.00"), StatusRevisaoTransacao.CONFIRMADA);
        t.criarEstorno();

        assertThatThrownBy(t::criarEstorno).isInstanceOf(TransacaoInvalidaException.class);
    }

    @Test
    void valorAcimaDoMaximo_eRecusado() {
        Transacao t = transacao(Transacao.VALOR_MAXIMO.add(BigDecimal.ONE), StatusRevisaoTransacao.CONFIRMADA);

        assertThatThrownBy(t::validar).isInstanceOf(TransacaoInvalidaException.class);
    }
}
