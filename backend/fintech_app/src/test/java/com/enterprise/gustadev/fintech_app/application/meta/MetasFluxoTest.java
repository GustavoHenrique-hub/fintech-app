package com.enterprise.gustadev.fintech_app.application.meta;

import com.enterprise.gustadev.fintech_app.application.meta.usecase.ConsultarMetasUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.GerenciarMetaUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.MovimentarMetaUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.RotinaMetasUseCase;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaConflitoException;
import com.enterprise.gustadev.fintech_app.domain.meta.exception.MetaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.meta.model.EstadoCompetenciaMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.ResumoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.VinculoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import com.enterprise.gustadev.fintech_app.domain.transacao.exception.TransacaoInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Fluxo do dinheiro das metas, com repositórios em memória. Hoje = 15/12/2026. */
class MetasFluxoTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 12, 15);
    private static final Clock RELOGIO = Clock.fixed(
            LocalDateTime.of(2026, 12, 15, 12, 0).atZone(Meta.FUSO).toInstant(), Meta.FUSO);

    private Fakes.Contas contas;
    private Fakes.Metas metas;
    private Fakes.Movimentos movimentos;
    private Fakes.Transacoes transacoes;
    private Fakes.Disparador disparador;
    private GerenciarMetaUseCase gerenciar;
    private MovimentarMetaUseCase movimentar;
    private ConsultarMetasUseCase consultar;
    private RotinaMetasUseCase rotina;

    @BeforeEach
    void montar() {
        contas = new Fakes.Contas();
        metas = new Fakes.Metas();
        movimentos = new Fakes.Movimentos();
        transacoes = new Fakes.Transacoes();
        disparador = new Fakes.Disparador();
        Fakes.Categorias categorias = new Fakes.Categorias();
        contas.add(Fakes.conta(1L, 1L, "1000.00"));
        contas.add(Fakes.conta(2L, 1L, "50.00"));
        contas.add(Fakes.conta(9L, 99L, "5000.00"));

        MovimentadorMeta movimentador = new MovimentadorMeta(metas, movimentos, contas, transacoes,
                new CategoriaDeMetas(categorias));
        NotificacoesMeta notificacoes = new NotificacoesMeta(disparador);
        gerenciar = new GerenciarMetaUseCase(metas, contas, movimentador, RELOGIO);
        movimentar = new MovimentarMetaUseCase(metas, movimentos, contas, movimentador, notificacoes, RELOGIO);
        consultar = new ConsultarMetasUseCase(metas, movimentos, RELOGIO);
        rotina = new RotinaMetasUseCase(metas, movimentos, contas, movimentar, notificacoes);
    }

    private Meta criar(String alvo, String mensal, int dia, long contaId) {
        return gerenciar.criar(1L, "USR001", new GerenciarMetaUseCase.DadosMeta(contaId, "CNT00" + contaId, "Carro",
                "car", "#7C3AED", new BigDecimal(alvo), new BigDecimal(mensal), (short) dia, null));
    }

    /** Meta criada no mês anterior, para a rotina poder depositar já neste mês. */
    private Meta criarNoMesPassado(String alvo, String mensal, int dia, long contaId) {
        Meta m = criar(alvo, mensal, dia, contaId);
        m.setCriadoEm(OffsetDateTime.of(2026, 11, 1, 10, 0, 0, 0, java.time.ZoneOffset.ofHours(-3)));
        m.setMesInicio((short) 11);
        m.setUltimaCompetenciaFechada("2026-11");
        return m;
    }

    @Test
    void depositoDoMes_tiraDaContaPoeNaMetaEGeraTransacaoDeMeta() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);

        MovimentoMeta mov = movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        assertThat(contas.saldo(1L)).isEqualByComparingTo("500.00");
        assertThat(meta.getValorGuardado()).isEqualByComparingTo("500.00");
        assertThat(mov.getCompetencia()).isEqualTo("2026-12");
        assertThat(transacoes.dados).hasSize(1);
        Transacao t = transacoes.dados.get(0);
        assertThat(t.getVinculo()).isEqualTo(VinculoTransacao.META_DEPOSITO);
        assertThat(t.getValor()).isEqualByComparingTo("-500.00");
        assertThat(t.isMovimentoDeMeta()).isTrue();
        assertThat(t.getOrigem()).isEqualTo(OrigemTransacao.manual);
        assertThat(mov.getTransacaoId()).isEqualTo(t.getId());
    }

    @Test
    void depositoDoMes_segundoCliqueNoMesmoMes_eRecusado() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        assertThatThrownBy(() -> movimentar.depositarMes(1L, meta.getId(), meta.getCode()))
                .isInstanceOf(MetaConflitoException.class);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("500.00");
        assertThat(transacoes.dados).hasSize(1);
    }

    @Test
    void depositoDoMes_semSaldo_naoMexeEmNada() {
        Meta meta = criar("10000.00", "500.00", 10, 2L);

        assertThatThrownBy(() -> movimentar.depositarMes(1L, meta.getId(), meta.getCode()))
                .isInstanceOf(MetaInvalidaException.class).hasMessageContaining("Saldo insuficiente");
        assertThat(contas.saldo(2L)).isEqualByComparingTo("50.00");
        assertThat(meta.getValorGuardado()).isEqualByComparingTo("0");
    }

    @Test
    void ultimoDeposito_soCobreOQueFalta_eConcluiAMeta() {
        Meta meta = criar("700.00", "500.00", 10, 1L);
        movimentar.aportar(1L, meta.getId(), meta.getCode(), new BigDecimal("300.00"));

        MovimentoMeta mov = movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        assertThat(mov.getValor()).isEqualByComparingTo("400.00");
        assertThat(meta.getStatus()).isEqualTo(StatusMeta.CONCLUIDA);
        assertThat(disparador.tipos).contains("META_CONCLUIDA");
    }

    @Test
    void metaDeOutroUsuario_respondeComoInexistente() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);

        assertThatThrownBy(() -> movimentar.depositarMes(99L, meta.getId(), meta.getCode()))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    @Test
    void revogar_exigeJustificativa() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        MovimentoMeta dep = movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        assertThatThrownBy(() -> movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                "curto", null, null)).isInstanceOf(MetaInvalidaException.class);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("500.00");
    }

    @Test
    void revogar_devolveParaAContaDeOrigemMesmoDepoisDeTrocarAContaDaMeta() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        MovimentoMeta dep = movimentar.depositarMes(1L, meta.getId(), meta.getCode());
        gerenciar.atualizar(1L, meta.getId(), meta.getCode(), new GerenciarMetaUseCase.DadosMeta(2L, "CNT002",
                "Carro", "car", "#7C3AED", new BigDecimal("10000.00"), new BigDecimal("500.00"), (short) 10, null));

        movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                "Precisei pagar o conserto da geladeira", null, null);

        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
        assertThat(contas.saldo(2L)).isEqualByComparingTo("50.00");
        assertThat(meta.getValorGuardado()).isEqualByComparingTo("0");
        assertThat(transacoes.dados).extracting(Transacao::getVinculo)
                .containsExactly(VinculoTransacao.META_DEPOSITO, VinculoTransacao.META_RETIRADA);
        assertThat(disparador.tipos).contains("META_REVOGADA");

        ResumoMeta resumo = consultar.detalhar(1L, meta.getId(), meta.getCode()).resumo();
        assertThat(resumo.estadoMesAtual()).isEqualTo(EstadoCompetenciaMeta.REVOGADO);
        assertThat(resumo.podeMarcarMes()).isTrue();
    }

    @Test
    void revogar_mesmoDepositoDuasVezes_eRecusado() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        MovimentoMeta dep = movimentar.depositarMes(1L, meta.getId(), meta.getCode());
        movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                "Precisei do dinheiro este mês", null, null);

        assertThatThrownBy(() -> movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                "Precisei do dinheiro este mês", null, null)).isInstanceOf(MetaConflitoException.class);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
    }

    @Test
    void revogar_limiteDeTresPorMes() {
        Meta meta = criar("10000.00", "100.00", 10, 1L);
        for (int i = 0; i < 3; i++) {
            MovimentoMeta dep = movimentar.depositarMes(1L, meta.getId(), meta.getCode());
            movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                    "Mudei de ideia sobre este mês", null, null);
        }
        MovimentoMeta quarto = movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        assertThatThrownBy(() -> movimentar.revogar(1L, meta.getId(), meta.getCode(), quarto.getId(), quarto.getCode(),
                "Mudei de ideia sobre este mês", null, null))
                .isInstanceOf(MetaInvalidaException.class).hasMessageContaining("Limite");
    }

    @Test
    void transacaoDeMeta_naoPodeSerEstornadaPelaTelaDeTransacoes() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        movimentar.depositarMes(1L, meta.getId(), meta.getCode());
        Transacao t = transacoes.dados.get(0);

        assertThatThrownBy(t::criarEstorno).isInstanceOf(TransacaoInvalidaException.class)
                .hasMessageContaining("meta");
    }

    @Test
    void encerrar_comSaldo_devolveTudoEEncerra() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);
        movimentar.depositarMes(1L, meta.getId(), meta.getCode());

        gerenciar.encerrar(1L, meta.getId(), meta.getCode(), null, null);

        assertThat(meta.getStatus()).isEqualTo(StatusMeta.ENCERRADA);
        assertThat(meta.getValorGuardado()).isEqualByComparingTo("0");
        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
        assertThat(consultar.listar(1L, false)).isEmpty();
    }

    @Test
    void criar_nomeRepetido_eRecusado() {
        criar("10000.00", "500.00", 10, 1L);
        assertThatThrownBy(() -> criar("5000.00", "100.00", 5, 1L))
                .isInstanceOf(MetaInvalidaException.class).hasMessageContaining("Carro");
    }

    @Test
    void criar_valorMensalMaiorQueAlvo_eRecusado() {
        assertThatThrownBy(() -> criar("100.00", "500.00", 10, 1L)).isInstanceOf(MetaInvalidaException.class);
    }

    // ── Rotina da meia-noite ────────────────────────────────────────────

    @Test
    void rotina_noDiaDoDeposito_depositaSozinhaEAvisa() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 15, 1L);

        RotinaMetasUseCase.Resultado r = rotina.processar(meta.getId(), meta.getCode(), HOJE);

        assertThat(r).isEqualTo(RotinaMetasUseCase.Resultado.DEPOSITADO);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("500.00");
        assertThat(transacoes.dados.get(0).getOrigem()).isEqualTo(OrigemTransacao.sistema);
        assertThat(disparador.tipos).containsExactly("META_DEPOSITO_AUTOMATICO");
        assertThat(consultar.detalhar(1L, meta.getId(), meta.getCode()).resumo().estadoMesAtual())
                .isEqualTo(EstadoCompetenciaMeta.DEPOSITADO_AUTO);
    }

    @Test
    void rotina_rodandoDuasVezes_naoDuplica() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 15, 1L);
        rotina.processar(meta.getId(), meta.getCode(), HOJE);

        RotinaMetasUseCase.Resultado r = rotina.processar(meta.getId(), meta.getCode(), HOJE);

        assertThat(r).isEqualTo(RotinaMetasUseCase.Resultado.NADA_A_FAZER);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("500.00");
        assertThat(transacoes.dados).hasSize(1);
    }

    @Test
    void rotina_antesDoDia_naoDeposita() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 20, 1L);

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.NADA_A_FAZER);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
    }

    @Test
    void rotina_servidorForaDoArNoDia_recuperaDepoisDentroDoMes() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 10, 1L);

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.DEPOSITADO);
    }

    @Test
    void rotina_metaCriadaDepoisDoDia_naoDepositaNoPrimeiroMes() {
        Meta meta = criar("10000.00", "500.00", 10, 1L);

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.NADA_A_FAZER);
        assertThat(consultar.detalhar(1L, meta.getId(), meta.getCode()).resumo().estadoMesAtual())
                .isEqualTo(EstadoCompetenciaMeta.PENDENTE);
    }

    @Test
    void rotina_semSaldo_ficaAtrasadaEAvisaUmaVezPorSemana() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 10, 2L);

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.SEM_SALDO);
        rotina.processar(meta.getId(), meta.getCode(), HOJE.plusDays(1));
        rotina.processar(meta.getId(), meta.getCode(), HOJE.plusDays(7));

        assertThat(disparador.tipos).containsExactly("META_DEPOSITO_SEM_SALDO", "META_DEPOSITO_SEM_SALDO");
        assertThat(contas.saldo(2L)).isEqualByComparingTo("50.00");
        assertThat(consultar.detalhar(1L, meta.getId(), meta.getCode()).resumo().estadoMesAtual())
                .isEqualTo(EstadoCompetenciaMeta.ATRASADO);
    }

    @Test
    void rotina_metaPausada_naoDeposita() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 10, 1L);
        gerenciar.pausar(1L, meta.getId(), meta.getCode());

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.NADA_A_FAZER);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
    }

    @Test
    void rotina_naoRefazMesRevogado() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 10, 1L);
        MovimentoMeta dep = movimentar.depositarMes(1L, meta.getId(), meta.getCode());
        movimentar.revogar(1L, meta.getId(), meta.getCode(), dep.getId(), dep.getCode(),
                "Precisei do dinheiro este mês", null, null);

        assertThat(rotina.processar(meta.getId(), meta.getCode(), HOJE)).isEqualTo(RotinaMetasUseCase.Resultado.NADA_A_FAZER);
        assertThat(contas.saldo(1L)).isEqualByComparingTo("1000.00");
    }

    @Test
    void rotina_viradaDeMes_avisaMesPuladoUmaVez() {
        Meta meta = criarNoMesPassado("10000.00", "500.00", 28, 1L);
        meta.setUltimaCompetenciaFechada(null);
        LocalDate primeiroDeJaneiro = LocalDate.of(2027, 1, 1);

        rotina.processar(meta.getId(), meta.getCode(), primeiroDeJaneiro);
        rotina.processar(meta.getId(), meta.getCode(), primeiroDeJaneiro.plusDays(1));

        assertThat(disparador.tipos).containsExactly("META_MES_PULADO");
        assertThat(disparador.dados.get(0)).containsEntry("competencia", YearMonth.of(2026, 12).toString());
    }
}
