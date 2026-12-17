package com.enterprise.gustadev.fintech_app.application.analiseia;

import com.enterprise.gustadev.fintech_app.application.analiseia.usecase.GerarAnaliseFinanceiraIaUseCase;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.AnaliseFinanceiraIA;
import com.enterprise.gustadev.fintech_app.domain.analiseia.model.ContextoFinanceiroUsuario;
import com.enterprise.gustadev.fintech_app.domain.analiseia.port.GeradorAnaliseIaPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.economia.model.MovimentacaoEconomia;
import com.enterprise.gustadev.fintech_app.domain.economia.port.MovimentacaoEconomiaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.StatusRevisaoTransacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoMovimentacaoEconomia;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GerarAnaliseFinanceiraIaUseCaseTest {

    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private TransacaoRepositoryPort transacaoRepository;
    @Mock private MovimentacaoEconomiaRepositoryPort economiaRepository;
    @Mock private CategoriaRepositoryPort categoriaRepository;
    @Mock private GeradorAnaliseIaPort geradorIa;

    private GerarAnaliseFinanceiraIaUseCase useCase;

    @BeforeEach
    void setUp() {
        useCase = new GerarAnaliseFinanceiraIaUseCase(
                contaRepository, transacaoRepository, economiaRepository, categoriaRepository, geradorIa);
    }

    @Test
    void deveConsolidarReceitasGastosEconomiasEChamarGeminiComCache() {
        ContaFinanceira conta = new ContaFinanceira(
                10L, 1L, "USR001", TipoConta.corrente, 1L, "BNC001",
                new BigDecimal("1000.00"), new BigDecimal("2500.00"), new BigDecimal("800.00"),
                true, true, OffsetDateTime.now(), null, "N", null);

        Categoria catSalario = new Categoria(1L, "Salário", TipoCategoria.RECEITA, "wallet", "#10B981", true, OffsetDateTime.now());
        Categoria catAlimentacao = new Categoria(2L, "Alimentação", TipoCategoria.GASTO, "utensils", "#EF4444", true, OffsetDateTime.now());

        Transacao receita = new Transacao(
                100L, conta, "N", "Salário mensal", new BigDecimal("5000.00"),
                LocalDate.of(2026, 12, 5), 1L, "CAT001", "Empresa X",
                OrigemTransacao.manual, StatusRevisaoTransacao.CONFIRMADA, null,
                false, null, null, 1, OffsetDateTime.now(), null, null);
        receita.setCategoriaTipo(TipoCategoria.RECEITA);
        receita.setSaldoAplicado(true);

        Transacao gasto = new Transacao(
                101L, conta, "N", "Mercado", new BigDecimal("1200.00"),
                LocalDate.of(2026, 12, 10), 2L, "CAT002", "Supermercado Central",
                OrigemTransacao.manual, StatusRevisaoTransacao.CONFIRMADA, null,
                false, null, null, 1, OffsetDateTime.now(), null, null);
        gasto.setCategoriaTipo(TipoCategoria.GASTO);
        gasto.setSaldoAplicado(true);

        Transacao pendente = new Transacao(
                102L, conta, "N", "Pendente", new BigDecimal("999.00"),
                LocalDate.of(2026, 12, 12), 2L, "CAT002", "Loja",
                OrigemTransacao.importado, StatusRevisaoTransacao.PENDENTE_REVISAO, (short) 70,
                false, null, null, 1, OffsetDateTime.now(), null, null);
        pendente.setCategoriaTipo(TipoCategoria.GASTO);
        pendente.setSaldoAplicado(false);

        MovimentacaoEconomia aporte = new MovimentacaoEconomia(
                1L, "ECO001", 10L, "CNT010", TipoMovimentacaoEconomia.APORTE,
                new BigDecimal("500.00"), "Reserva",
                OffsetDateTime.of(2026, 12, 6, 10, 0, 0, 0, ZoneOffset.UTC),
                OffsetDateTime.now());

        when(contaRepository.listarPorUsuario(1L)).thenReturn(List.of(conta));
        when(economiaRepository.listarPorConta(10L)).thenReturn(List.of(aporte));
        when(transacaoRepository.listarPorUsuario(1L)).thenReturn(List.of(receita, gasto, pendente));
        when(categoriaRepository.listarPadrao()).thenReturn(List.of(catSalario, catAlimentacao));

        AnaliseFinanceiraIA respostaIa = new AnaliseFinanceiraIA(
                84, "EXCELENTE", "Resumo", "Receitas ok", "Gastos ok", "Economias ok",
                List.of(), List.of(), new BigDecimal("600.00"), "gemini-3.8-flash", OffsetDateTime.now(), false);
        when(geradorIa.gerarAnalise(any())).thenReturn(respostaIa);

        LocalDate inicio = LocalDate.of(2026, 12, 1);
        LocalDate fim = LocalDate.of(2026, 12, 31);

        AnaliseFinanceiraIA primeira = useCase.executar(1L, 10L, inicio, fim, false);
        assertFalse(primeira.emCache());
        assertEquals(84, primeira.scoreSaude());

        ArgumentCaptor<ContextoFinanceiroUsuario> captor = ArgumentCaptor.forClass(ContextoFinanceiroUsuario.class);
        verify(geradorIa, times(1)).gerarAnalise(captor.capture());

        ContextoFinanceiroUsuario ctx = captor.getValue();
        assertEquals(new BigDecimal("5000.00"), ctx.totalReceitas());
        assertEquals(new BigDecimal("1200.00"), ctx.totalGastos());
        assertEquals(new BigDecimal("3800.00"), ctx.sobraPeriodo());
        assertEquals(new BigDecimal("800.00"), ctx.saldoEconomiasTotal());
        assertEquals(new BigDecimal("500.00"), ctx.aportesEconomiasPeriodo());
        assertEquals(1, ctx.pendentesRevisao());
        assertEquals("Alimentação", ctx.gastosPorCategoria().get(0).nome());

        // Segunda chamada usa cache e não aciona o Gemini novamente
        AnaliseFinanceiraIA segunda = useCase.executar(1L, 10L, inicio, fim, false);
        assertTrue(segunda.emCache());
        verify(geradorIa, times(1)).gerarAnalise(any());

        // Forçar atualização ignora cache
        AnaliseFinanceiraIA forcada = useCase.executar(1L, 10L, inicio, fim, true);
        assertFalse(forcada.emCache());
        verify(geradorIa, times(2)).gerarAnalise(any());
    }

    @Test
    void deveRetornarSemDadosSemChamarGeminiQuandoNaoHaMovimentacao() {
        when(contaRepository.listarPorUsuario(2L)).thenReturn(List.of());
        when(transacaoRepository.listarPorUsuario(2L)).thenReturn(List.of());
        when(categoriaRepository.listarPadrao()).thenReturn(List.of());

        AnaliseFinanceiraIA resultado = useCase.executar(
                2L, null, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31), false);

        assertEquals("SEM_DADOS", resultado.classificacaoSaude());
        verify(geradorIa, never()).gerarAnalise(any());
    }

    @Test
    void deveOrientarRevisaoQuandoExistemApenasLancamentosPendentes() {
        ContaFinanceira conta = new ContaFinanceira(
                10L, 2L, "USR002", TipoConta.corrente, 1L, "BNC001",
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                true, true, OffsetDateTime.now(), null, "N", null);

        Transacao pendente = new Transacao(
                200L, conta, "N", "Extrato pendente", new BigDecimal("150.00"),
                LocalDate.of(2026, 12, 10), 2L, "CAT002", "Padaria",
                OrigemTransacao.importado, StatusRevisaoTransacao.PENDENTE_REVISAO, (short) 80,
                false, null, null, 1, OffsetDateTime.now(), null, null);
        pendente.setCategoriaTipo(TipoCategoria.GASTO);
        pendente.setSaldoAplicado(false);

        when(contaRepository.listarPorUsuario(2L)).thenReturn(List.of(conta));
        when(economiaRepository.listarPorConta(10L)).thenReturn(List.of());
        when(transacaoRepository.listarPorUsuario(2L)).thenReturn(List.of(pendente));
        when(categoriaRepository.listarPadrao()).thenReturn(List.of());

        AnaliseFinanceiraIA resultado = useCase.executar(
                2L, 10L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31), false);

        assertEquals("SEM_DADOS", resultado.classificacaoSaude());
        assertTrue(resultado.resumoExecutivo().contains("1 lançamento pendente"));
        assertFalse(resultado.alertas().isEmpty());
        verify(geradorIa, never()).gerarAnalise(any());
    }

    @Test
    void deveRecusarContaQueNaoPertenceAoUsuario() {
        when(contaRepository.listarPorUsuario(1L)).thenReturn(List.of());

        assertThrows(IllegalArgumentException.class, () ->
                useCase.executar(1L, 999L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31), false));
        verify(geradorIa, never()).gerarAnalise(any());
    }

    @Test
    void deveRecusarPeriodoMaiorQueUmAnoSemChamarAIa() {
        // Período gigante só serve para inflar o custo da chamada ao Gemini.
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> useCase.executar(
                1L, null, LocalDate.of(1990, 1, 1), LocalDate.of(2026, 12, 31), false));
        assertTrue(ex.getMessage().contains("1 ano"));
        verifyNoInteractions(geradorIa);
    }
}
