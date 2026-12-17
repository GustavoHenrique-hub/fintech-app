package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LimitadorEIdempotenciaTest {

    /** Relógio controlável para simular a passagem da janela. */
    static final class RelogioFalso extends Clock {
        Instant agora = Instant.parse("2026-01-01T00:00:00Z");
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return agora; }
    }

    @Test
    void limitador_bloqueiaDepoisDoMaximo_eLiberaQuandoAJanelaPassa() {
        RelogioFalso relogio = new RelogioFalso();
        LimitadorTentativas limitador = new LimitadorTentativas(relogio);

        for (int i = 0; i < 3; i++) {
            assertThat(limitador.tentar("login:ip:1.2.3.4", 3, Duration.ofMinutes(15))).isTrue();
        }
        assertThat(limitador.tentar("login:ip:1.2.3.4", 3, Duration.ofMinutes(15))).isFalse();
        assertThat(limitador.segundosParaLiberar("login:ip:1.2.3.4")).isPositive();
        // outra chave não é afetada
        assertThat(limitador.tentar("login:ip:5.6.7.8", 3, Duration.ofMinutes(15))).isTrue();

        relogio.agora = relogio.agora.plus(Duration.ofMinutes(16));
        assertThat(limitador.tentar("login:ip:1.2.3.4", 3, Duration.ofMinutes(15))).isTrue();
    }

    @Test
    void limitador_limparZeraAContagem() {
        LimitadorTentativas limitador = new LimitadorTentativas(new RelogioFalso());
        limitador.tentar("k", 1, Duration.ofMinutes(1));
        assertThat(limitador.bloqueado("k", 1)).isTrue();

        limitador.limpar("k");

        assertThat(limitador.bloqueado("k", 1)).isFalse();
    }

    @Test
    void idempotencia_mesmaChave_devolveOMesmoResultadoSemReexecutar() {
        IdempotenciaRequisicoes idem = new IdempotenciaRequisicoes(new RelogioFalso());
        AtomicInteger execucoes = new AtomicInteger();

        String r1 = idem.executar(1L, "chave-123456", () -> "resultado-" + execucoes.incrementAndGet());
        String r2 = idem.executar(1L, "chave-123456", () -> "resultado-" + execucoes.incrementAndGet());

        assertThat(r1).isEqualTo(r2).isEqualTo("resultado-1");
        assertThat(execucoes).hasValue(1);
    }

    @Test
    void idempotencia_chaveEscopadaPorUsuario() {
        IdempotenciaRequisicoes idem = new IdempotenciaRequisicoes(new RelogioFalso());

        String r1 = idem.executar(1L, "chave-123456", () -> "do-usuario-1");
        String r2 = idem.executar(2L, "chave-123456", () -> "do-usuario-2");

        assertThat(r1).isEqualTo("do-usuario-1");
        assertThat(r2).isEqualTo("do-usuario-2");
    }

    @Test
    void idempotencia_falhaLiberaAChaveParaNovaTentativa() {
        IdempotenciaRequisicoes idem = new IdempotenciaRequisicoes(new RelogioFalso());

        assertThatThrownBy(() -> idem.executar(1L, "chave-123456", () -> { throw new IllegalStateException("x"); }))
                .isInstanceOf(IllegalStateException.class);

        assertThat(idem.executar(1L, "chave-123456", () -> "ok")).isEqualTo("ok");
    }

    @Test
    void idempotencia_requisicaoSimultanea_comMesmaChave_recebe409() {
        IdempotenciaRequisicoes idem = new IdempotenciaRequisicoes(new RelogioFalso());

        assertThatThrownBy(() -> idem.executar(1L, "chave-123456",
                () -> idem.executar(1L, "chave-123456", () -> "interna")))
                .isInstanceOf(RequisicaoDuplicadaException.class);
    }

    @Test
    void idempotencia_semChave_executaNormalmente_eChaveMalFormadaERecusada() {
        IdempotenciaRequisicoes idem = new IdempotenciaRequisicoes(new RelogioFalso());

        assertThat(idem.executar(1L, null, () -> "ok")).isEqualTo("ok");
        assertThatThrownBy(() -> idem.executar(1L, "curta", () -> "x"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> idem.executar(1L, "tem espaço e <script>", () -> "x"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
