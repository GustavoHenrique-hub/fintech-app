package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.CriarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DebitarCaixinhaAutomaticoUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DebitarCaixinhaAutomaticoUseCase.Resultado;
import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.VinculoTransacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Débito automático do gasto fixo (RN-CX-01 a 06). Hoje = 15/12/2026, débito no dia 10. */
class DebitoAutomaticoCaixinhaTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 12, 15);

    private Fakes.Contas contas;
    private Fakes.Categorias categorias;
    private Fakes.Caixinhas caixinhas;
    private Fakes.Transacoes transacoes;
    private Fakes.Disparador disparador;
    private DebitarCaixinhaAutomaticoUseCase debitar;
    private Categoria assinaturas;
    private Categoria mercado;

    @BeforeEach
    void montar() {
        contas = new Fakes.Contas();
        categorias = new Fakes.Categorias();
        caixinhas = new Fakes.Caixinhas();
        transacoes = new Fakes.Transacoes();
        disparador = new Fakes.Disparador();
        contas.add(Fakes.conta(1L, 1L, "100.00"));
        assinaturas = Fakes.categoria(10L, "Assinaturas", TipoCategoria.GASTO);
        assinaturas.setNatureza(NaturezaCategoria.FIXO);
        mercado = Fakes.categoria(11L, "Mercado", TipoCategoria.GASTO);
        mercado.setNatureza(NaturezaCategoria.VARIAVEL);
        categorias.salvar(assinaturas);
        categorias.salvar(mercado);
        debitar = new DebitarCaixinhaAutomaticoUseCase(caixinhas, categorias, contas, transacoes,
                new NotificacoesMeta(disparador));
    }

    private CaixinhaOrcamento caixinha(Categoria categoria, boolean debito) {
        return new CriarCaixinhaUseCase(caixinhas, contas, categorias).executar(1L, "USR001", 1L, "CNT001",
                categoria.getId(), categoria.getCode(), new BigDecimal("150.00"), true, (short) 11, (short) 2026,
                debito, debito ? (short) 10 : null);
    }

    private void gasto(String valor, StatusRevisaoTransacao status) {
        ContaFinanceira conta = contas.dados.get(1L);
        Transacao t = new Transacao(conta, new BigDecimal(valor), LocalDate.of(2026, 12, 5), assinaturas.getId(),
                assinaturas.getCode(), OrigemTransacao.importado);
        t.setCategoriaTipo(TipoCategoria.GASTO);
        t.setStatusRevisao(status);
        transacoes.salvar(t);
    }

    @Test
    void caixinhaDeGastoVariavel_naoAceitaDebitoAutomatico() {
        assertThatThrownBy(() -> caixinha(mercado, true))
                .isInstanceOf(CaixinhaInvalidaException.class).hasMessageContaining("variável");
    }

    @Test
    void semGastoNoMes_lancaOValorPlanejado_mesmoDeixandoSaldoNegativo() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE)).isEqualTo(Resultado.LANCADO);

        Transacao t = transacoes.dados.get(0);
        assertThat(t.getVinculo()).isEqualTo(VinculoTransacao.CAIXINHA_DEBITO_AUTO);
        assertThat(t.getOrigem()).isEqualTo(OrigemTransacao.sistema);
        assertThat(t.getValor()).isEqualByComparingTo("150.00");
        assertThat(contas.saldo(1L)).isEqualByComparingTo("-50.00");
        assertThat(disparador.tipos).containsExactly("CAIXINHA_DEBITO_AUTOMATICO", "CAIXINHA_SALDO_NEGATIVO");
    }

    @Test
    void rodandoDuasVezesNoMes_lancaUmaVezSo() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);
        debitar.processar(c.getId(), c.getCode(), HOJE);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE.plusDays(1))).isEqualTo(Resultado.NADA_A_FAZER);
        assertThat(transacoes.dados).hasSize(1);
    }

    @Test
    void gastoJaLancadoNoMes_naoLancaDeNovo() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);
        gasto("150.00", StatusRevisaoTransacao.CONFIRMADA);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE)).isEqualTo(Resultado.JA_LANCADO);
        assertThat(transacoes.dados).hasSize(1);
        assertThat(disparador.tipos).isEmpty();
    }

    @Test
    void gastoParcial_avisaENaoCompleta() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);
        gasto("80.00", StatusRevisaoTransacao.CONFIRMADA);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE)).isEqualTo(Resultado.PARCIAL);
        assertThat(transacoes.dados).hasSize(1);
        assertThat(disparador.tipos).containsExactly("CAIXINHA_DEBITO_PARCIAL");
    }

    @Test
    void gastoPendenteDeRevisao_avisaParaRevisarENaoLanca() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);
        gasto("150.00", StatusRevisaoTransacao.PENDENTE_REVISAO);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE)).isEqualTo(Resultado.PENDENTE_REVISAO);
        assertThat(disparador.tipos).containsExactly("CAIXINHA_DEBITO_PENDENTE_REVISAO");
    }

    @Test
    void antesDoDiaDoDebito_naoFazNada() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);

        assertThat(debitar.processar(c.getId(), c.getCode(), LocalDate.of(2026, 12, 9))).isEqualTo(Resultado.NADA_A_FAZER);
        assertThat(transacoes.dados).isEmpty();
    }

    @Test
    void categoriaQueVirouVariavel_naoEDebitada() {
        CaixinhaOrcamento c = caixinha(assinaturas, true);
        assinaturas.setNatureza(NaturezaCategoria.VARIAVEL);

        assertThat(debitar.processar(c.getId(), c.getCode(), HOJE)).isEqualTo(Resultado.NADA_A_FAZER);
        assertThat(transacoes.dados).isEmpty();
    }
}
