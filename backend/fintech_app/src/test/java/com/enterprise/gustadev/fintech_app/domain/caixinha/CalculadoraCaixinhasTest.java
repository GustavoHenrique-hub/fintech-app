package com.enterprise.gustadev.fintech_app.domain.caixinha;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CalculadoraCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinha;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoContaCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.StatusCaixinha;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CalculadoraCaixinhasTest {

    private static final YearMonth DEZ = YearMonth.of(2026, 12);
    private static final long CARRO = 10L;
    private static final long MERCADO = 20L;
    private static final long OUTROS = 30L;

    private final ContaFinanceira contaA = conta(1L, "1000.00");
    private final ContaFinanceira contaB = conta(2L, "500.00");
    private final Map<Long, Categoria> categorias = Map.of(
            CARRO, categoria(CARRO, "Carro", TipoCategoria.GASTO),
            MERCADO, categoria(MERCADO, "Mercado", TipoCategoria.GASTO),
            OUTROS, categoria(OUTROS, "Outros", TipoCategoria.AMBOS));

    // ── helpers ─────────────────────────────────────────────────────────

    private static ContaFinanceira conta(long id, String saldo) {
        ContaFinanceira c = new ContaFinanceira(id, 1L, "USR001", TipoConta.corrente, 7L, "BNK007",
                BigDecimal.ZERO, new BigDecimal(saldo), new BigDecimal("300.00"),
                false, true, OffsetDateTime.now(), null, "N", null);
        c.setCode("CNT00" + id);
        return c;
    }

    private static Categoria categoria(long id, String nome, TipoCategoria tipo) {
        Categoria c = new Categoria(id, nome, tipo, "icone", "#123456", true, OffsetDateTime.now());
        c.setCode("CAT0" + id);
        return c;
    }

    private static CaixinhaOrcamento caixinha(ContaFinanceira conta, long categoriaId, String valor) {
        return caixinha(conta, categoriaId, valor, true, DEZ);
    }

    private static CaixinhaOrcamento caixinha(ContaFinanceira conta, long categoriaId, String valor,
                                              boolean recorrente, YearMonth inicio) {
        CaixinhaOrcamento c = new CaixinhaOrcamento(1L, "USR001", conta.getId(), conta.getCode(),
                categoriaId, "CAT0" + categoriaId, new BigDecimal(valor), recorrente,
                (short) inicio.getMonthValue(), (short) inicio.getYear());
        c.setId((long) (Math.random() * 1_000_000));
        return c;
    }

    private Transacao gasto(ContaFinanceira conta, long categoriaId, String valor) {
        return transacao(conta, categoriaId, valor, StatusRevisaoTransacao.CONFIRMADA, LocalDate.of(2026, 12, 5));
    }

    private Transacao transacao(ContaFinanceira conta, long categoriaId, String valor,
                                StatusRevisaoTransacao status, LocalDate data) {
        Transacao t = new Transacao(conta, new BigDecimal(valor), data, categoriaId, "CAT0" + categoriaId,
                OrigemTransacao.importado);
        t.setStatusRevisao(status);
        t.setCategoriaTipo(categorias.get(categoriaId).getTipo());
        t.setSaldoAplicado(status != StatusRevisaoTransacao.PENDENTE_REVISAO);
        return t;
    }

    private ResumoCaixinhas calcular(List<CaixinhaOrcamento> caixinhas, List<Transacao> transacoes,
                                     List<ContaFinanceira> contas) {
        return CalculadoraCaixinhas.calcular(DEZ, DEZ, caixinhas, transacoes, contas, categorias);
    }

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    // ── cálculo por caixinha ────────────────────────────────────────────

    @Test
    void gastoParcial_reservaSoORestante_semCobrarDuasVezes() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")),
                List.of(gasto(contaA, CARRO, "200.00")), List.of(contaA));

        ResumoCaixinha carro = r.caixinhas().get(0);
        assertThat(carro.valorGasto()).isEqualByComparingTo("200.00");
        assertThat(carro.reservaRestante()).isEqualByComparingTo("400.00");
        assertThat(carro.valorExcedente()).isEqualByComparingTo("0");
        assertThat(carro.percentualConsumido()).isEqualByComparingTo("33.33");
        assertThat(carro.status()).isEqualTo(StatusCaixinha.DENTRO_DO_LIMITE);
        assertThat(carro.categoriaNome()).isEqualTo("Carro");
        // saldo 1000 (já sem os 200 gastos) - 400 ainda reservados
        assertThat(r.saldoLivre()).isEqualByComparingTo("600.00");
    }

    @Test
    void gastoZerado_reservaOValorTodo() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")), List.of(), List.of(contaA));

        ResumoCaixinha carro = r.caixinhas().get(0);
        assertThat(carro.valorGasto()).isEqualByComparingTo("0");
        assertThat(carro.reservaRestante()).isEqualByComparingTo("600.00");
        assertThat(carro.percentualConsumido()).isEqualByComparingTo("0");
        assertThat(carro.status()).isEqualTo(StatusCaixinha.DENTRO_DO_LIMITE);
        assertThat(r.saldoLivre()).isEqualByComparingTo("400.00");
    }

    @Test
    void estouro_naoReservaNadaEMostraOExcedente() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")),
                List.of(gasto(contaA, CARRO, "400.00"), gasto(contaA, CARRO, "250.00")), List.of(contaA));

        ResumoCaixinha carro = r.caixinhas().get(0);
        assertThat(carro.valorGasto()).isEqualByComparingTo("650.00");
        assertThat(carro.reservaRestante()).isEqualByComparingTo("0");
        assertThat(carro.valorExcedente()).isEqualByComparingTo("50.00");
        assertThat(carro.percentualConsumido()).isEqualByComparingTo("108.33");
        assertThat(carro.status()).isEqualTo(StatusCaixinha.ESTOURADA);
        assertThat(r.totalExcedente()).isEqualByComparingTo("50.00");
        assertThat(r.saldoLivre()).isEqualByComparingTo("1000.00");
    }

    @Test
    void gastoIgualAoPlanejado_limiteAlcancado() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")),
                List.of(gasto(contaA, CARRO, "600.00")), List.of(contaA));

        assertThat(r.caixinhas().get(0).status()).isEqualTo(StatusCaixinha.LIMITE_ALCANCADO);
        assertThat(r.caixinhas().get(0).reservaRestante()).isEqualByComparingTo("0");
    }

    @Test
    void oitentaPorCento_proximoDoLimite() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")),
                List.of(gasto(contaA, CARRO, "480.00")), List.of(contaA));

        assertThat(r.caixinhas().get(0).status()).isEqualTo(StatusCaixinha.PROXIMO_DO_LIMITE);
    }

    // ── várias caixinhas e contas ───────────────────────────────────────

    @Test
    void multiplasCaixinhasEmContasDiferentes_cadaContaDescontaSoAsSuas() {
        List<CaixinhaOrcamento> caixinhas = List.of(
                caixinha(contaA, CARRO, "600.00"),
                caixinha(contaA, MERCADO, "800.00"),
                caixinha(contaB, MERCADO, "300.00"));
        List<Transacao> transacoes = List.of(
                gasto(contaA, CARRO, "200.00"),
                gasto(contaA, MERCADO, "900.00"),   // estourou 100 na conta A
                gasto(contaB, MERCADO, "100.00"));  // gasto da conta B não abate a caixinha da A

        ResumoCaixinhas r = calcular(caixinhas, transacoes, List.of(contaA, contaB));

        assertThat(r.totalPlanejado()).isEqualByComparingTo("1700.00");
        assertThat(r.totalGastoEmCaixinhas()).isEqualByComparingTo("1200.00");
        assertThat(r.totalReservadoRestante()).isEqualByComparingTo("600.00"); // 400 + 0 + 200
        assertThat(r.saldoAtual()).isEqualByComparingTo("1500.00");            // sem economias
        assertThat(r.saldoLivre()).isEqualByComparingTo("900.00");

        ResumoContaCaixinhas a = r.contas().get(0);
        ResumoContaCaixinhas b = r.contas().get(1);
        assertThat(a.totalReservado()).isEqualByComparingTo("400.00");
        assertThat(a.saldoLivre()).isEqualByComparingTo("600.00");
        assertThat(b.totalReservado()).isEqualByComparingTo("200.00");
        assertThat(b.saldoLivre()).isEqualByComparingTo("300.00");

        // a estourada vem primeiro
        assertThat(r.caixinhas().get(0).status()).isEqualTo(StatusCaixinha.ESTOURADA);
    }

    @Test
    void saldoLivrePodeFicarNegativo() {
        ResumoCaixinhas r = calcular(List.of(caixinha(contaB, CARRO, "800.00")), List.of(), List.of(contaB));
        assertThat(r.saldoLivre()).isEqualByComparingTo("-300.00");
    }

    @Test
    void caixinhaDeContaForaDoFiltro_eIgnorada() {
        ResumoCaixinhas r = calcular(
                List.of(caixinha(contaA, CARRO, "600.00"), caixinha(contaB, CARRO, "100.00")),
                List.of(), List.of(contaB));

        assertThat(r.caixinhas()).hasSize(1);
        assertThat(r.totalReservadoRestante()).isEqualByComparingTo("100.00");
        assertThat(r.saldoLivre()).isEqualByComparingTo("400.00");
    }

    // ── o que conta como gasto ──────────────────────────────────────────

    @Test
    void pendenteDeRevisao_naoAbateAReserva_masApareceAParte() {
        Transacao pendente = transacao(contaA, CARRO, "150.00",
                StatusRevisaoTransacao.PENDENTE_REVISAO, LocalDate.of(2026, 12, 8));

        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")), List.of(pendente), List.of(contaA));

        assertThat(r.caixinhas().get(0).valorGasto()).isEqualByComparingTo("0");
        assertThat(r.caixinhas().get(0).gastoPendenteRevisao()).isEqualByComparingTo("150.00");
        assertThat(r.caixinhas().get(0).reservaRestante()).isEqualByComparingTo("600.00");
        assertThat(r.totalPendenteRevisao()).isEqualByComparingTo("150.00");
    }

    @Test
    void estornadaIgnoradaEDeOutroMes_naoContam() {
        Transacao estornada = gasto(contaA, CARRO, "100.00");
        estornada.setEstornadoAt(OffsetDateTime.now());
        Transacao estorno = gasto(contaA, CARRO, "100.00");
        estorno.setIndEstorno("S");
        Transacao ignorada = gasto(contaA, CARRO, "100.00");
        ignorada.setStatusRevisao(StatusRevisaoTransacao.IGNORADA);
        Transacao novembro = transacao(contaA, CARRO, "100.00",
                StatusRevisaoTransacao.CONFIRMADA, LocalDate.of(2026, 11, 30));

        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, CARRO, "600.00")),
                List.of(estornada, estorno, ignorada, novembro), List.of(contaA));

        assertThat(r.caixinhas().get(0).valorGasto()).isEqualByComparingTo("0");
    }

    @Test
    void categoriaAmbos_somaSoOsValoresNegativos() {
        List<Transacao> transacoes = new ArrayList<>(List.of(
                gasto(contaA, OUTROS, "-70.00"),
                gasto(contaA, OUTROS, "500.00")));   // entrada: não é gasto

        ResumoCaixinhas r = calcular(List.of(caixinha(contaA, OUTROS, "100.00")), transacoes, List.of(contaA));

        assertThat(r.caixinhas().get(0).valorGasto()).isEqualByComparingTo("70.00");
        assertThat(r.caixinhas().get(0).reservaRestante()).isEqualByComparingTo("30.00");
    }

    // ── vigência ────────────────────────────────────────────────────────

    @Test
    void mesEncerrado_naoReservaNada() {
        ResumoCaixinhas r = CalculadoraCaixinhas.calcular(YearMonth.of(2026, 11), DEZ,
                List.of(caixinha(contaA, CARRO, "600.00", true, YearMonth.of(2026, 1))),
                List.of(transacao(contaA, CARRO, "200.00", StatusRevisaoTransacao.CONFIRMADA, LocalDate.of(2026, 11, 3))),
                List.of(contaA), categorias);

        assertThat(r.mesEncerrado()).isTrue();
        assertThat(r.caixinhas().get(0).valorGasto()).isEqualByComparingTo("200.00");
        assertThat(r.caixinhas().get(0).reservaRestante()).isEqualByComparingTo("0");
        assertThat(r.saldoLivre()).isEqualByComparingTo(r.saldoAtual());
    }

    @Test
    void caixinhaInativaOuForaDaVigencia_naoEntra() {
        CaixinhaOrcamento inativa = caixinha(contaA, CARRO, "600.00");
        inativa.desativar();
        CaixinhaOrcamento futura = caixinha(contaA, MERCADO, "300.00", true, YearMonth.of(2027, 1));
        CaixinhaOrcamento outroMes = caixinha(contaA, OUTROS, "50.00", false, YearMonth.of(2026, 11));

        ResumoCaixinhas r = calcular(List.of(inativa, futura, outroMes), List.of(), List.of(contaA));

        assertThat(r.caixinhas()).isEmpty();
        assertThat(r.saldoLivre()).isEqualByComparingTo("1000.00");
    }

    @Test
    void caixinhaDoMes_prevaleceSobreARecorrente() {
        CaixinhaOrcamento recorrente = caixinha(contaA, CARRO, "600.00", true, YearMonth.of(2026, 1));
        CaixinhaOrcamento soDezembro = caixinha(contaA, CARRO, "900.00", false, DEZ);

        List<CaixinhaOrcamento> vigentes = CalculadoraCaixinhas.selecionarVigentes(
                List.of(recorrente, soDezembro), DEZ);

        assertThat(vigentes).containsExactly(soDezembro);
        assertThat(CalculadoraCaixinhas.selecionarVigentes(List.of(recorrente, soDezembro), YearMonth.of(2027, 1)))
                .containsExactly(recorrente);
    }

    @Test
    void status_regrasDeFronteira() {
        assertThat(StatusCaixinha.de(bd("79.99"), bd("100"), bd("79.99"))).isEqualTo(StatusCaixinha.DENTRO_DO_LIMITE);
        assertThat(StatusCaixinha.de(bd("80"), bd("100"), bd("80.00"))).isEqualTo(StatusCaixinha.PROXIMO_DO_LIMITE);
        assertThat(StatusCaixinha.de(bd("99.99"), bd("100"), bd("99.99"))).isEqualTo(StatusCaixinha.PROXIMO_DO_LIMITE);
        assertThat(StatusCaixinha.de(bd("100.00"), bd("100"), bd("100.00"))).isEqualTo(StatusCaixinha.LIMITE_ALCANCADO);
        assertThat(StatusCaixinha.de(bd("100.01"), bd("100"), bd("100.01"))).isEqualTo(StatusCaixinha.ESTOURADA);
    }
}
