package com.enterprise.gustadev.fintech_app.domain.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.CalculadoraMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.EstadoCompetenciaMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.ResumoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraMetaTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 12, 15);

    private static Meta meta(String alvo, String mensal, String guardado, int dia, LocalDate limite) {
        Meta m = new Meta(1L, "MET001", 1L, "USR001", 1L, "CNT001", "Carro", null, null,
                new BigDecimal(alvo), new BigDecimal(mensal), (short) dia, limite, new BigDecimal(guardado),
                StatusMeta.ATIVA, (short) 9, (short) 2026, 1,
                OffsetDateTime.of(2026, 9, 1, 10, 0, 0, 0, ZoneOffset.ofHours(-3)), null);
        return m;
    }

    private static MovimentoMeta deposito(Meta m, String competencia, boolean automatico, boolean revogado) {
        MovimentoMeta mov = MovimentoMeta.novo(m, 1L, "CNT001", TipoMovimentoMeta.DEPOSITO_MENSAL,
                new BigDecimal("500.00"), YearMonth.parse(competencia), automatico, null);
        mov.setId((long) competencia.hashCode());
        if (revogado) mov.revogar();
        return mov;
    }

    @Test
    void historico_mostraCadaMesComOEstadoCerto() {
        Meta m = meta("10000.00", "500.00", "1000.00", 20, null);
        List<MovimentoMeta> movs = List.of(
                deposito(m, "2026-09", false, false),
                deposito(m, "2026-10", true, false),
                deposito(m, "2026-11", false, true));

        ResumoMeta r = CalculadoraMeta.resumir(m, movs, HOJE);

        assertThat(r.competencias()).extracting(c -> c.estado()).containsExactly(
                EstadoCompetenciaMeta.DEPOSITADO, EstadoCompetenciaMeta.DEPOSITADO_AUTO,
                EstadoCompetenciaMeta.REVOGADO, EstadoCompetenciaMeta.PENDENTE);
        assertThat(r.podeMarcarMes()).isTrue();
    }

    @Test
    void mesPassadoSemDeposito_ePulado_eMesAtualDepoisDoDia_eAtrasado() {
        Meta m = meta("10000.00", "500.00", "0", 10, null);

        assertThat(CalculadoraMeta.estadoDo(m, List.of(), YearMonth.of(2026, 10), HOJE)).isEqualTo(EstadoCompetenciaMeta.PULADO);
        assertThat(CalculadoraMeta.estadoDo(m, List.of(), YearMonth.of(2026, 12), HOJE)).isEqualTo(EstadoCompetenciaMeta.ATRASADO);
    }

    @Test
    void previsao_contaAPartirDoProximoMesQuandoOAtualJaFoiDepositado() {
        Meta m = meta("2000.00", "500.00", "500.00", 10, null);

        ResumoMeta r = CalculadoraMeta.resumir(m, List.of(deposito(m, "2026-12", false, false)), HOJE);

        assertThat(r.mesesRestantes()).isEqualTo(3);
        assertThat(r.previsaoConclusao()).isEqualTo(YearMonth.of(2027, 3));
        assertThat(r.podeMarcarMes()).isFalse();
    }

    @Test
    void prazo_calculaQuantoGuardarPorMesParaChegarNaData() {
        Meta m = meta("6000.00", "500.00", "0", 20, LocalDate.of(2027, 5, 31));

        ResumoMeta r = CalculadoraMeta.resumir(m, List.of(), HOJE);

        // dez/26 a mai/27 = 6 meses: 6000 / 6 = 1000 por mês; no ritmo de 500 acaba em nov/27.
        assertThat(r.valorMensalParaPrazo()).isEqualByComparingTo("1000.00");
        assertThat(r.noPrazo()).isFalse();
        assertThat(r.previsaoConclusao()).isEqualTo(YearMonth.of(2027, 11));
    }

    @Test
    void entradaQueAlcancaOAlvo_concluiESaidaAbaixoReabre() {
        Meta m = meta("1000.00", "500.00", "500.00", 10, null);

        m.registrarEntrada(new BigDecimal("500.00"));
        assertThat(m.getStatus()).isEqualTo(StatusMeta.CONCLUIDA);

        m.registrarSaida(new BigDecimal("200.00"));
        assertThat(m.getStatus()).isEqualTo(StatusMeta.ATIVA);
        assertThat(m.valorDoDepositoMensal()).isEqualByComparingTo("200.00");
    }
}
