package com.enterprise.gustadev.fintech_app.application.caixinha;

import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.AtualizarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.BuscarResumoCaixinhasUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.CriarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DesativarCaixinhaUseCase;
import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.ResumoCaixinhas;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.categoria.port.CategoriaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.model.ContaFinanceira;
import com.enterprise.gustadev.fintech_app.domain.contafinanceira.port.ContaFinanceiraRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoConta;
import com.enterprise.gustadev.fintech_app.domain.shared.exception.RecursoNaoEncontradoException;
import com.enterprise.gustadev.fintech_app.domain.transacao.port.TransacaoRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CaixinhaUseCasesTest {

    @Mock private CaixinhaOrcamentoRepositoryPort repository;
    @Mock private ContaFinanceiraRepositoryPort contaRepository;
    @Mock private CategoriaRepositoryPort categoriaRepository;
    @Mock private TransacaoRepositoryPort transacaoRepository;

    private static ContaFinanceira conta(long id, long usuarioId, boolean ativa) {
        ContaFinanceira c = new ContaFinanceira(id, usuarioId, "USR001", TipoConta.corrente, 7L, "BNK007",
                BigDecimal.ZERO, new BigDecimal("1000.00"), BigDecimal.ZERO,
                false, ativa, OffsetDateTime.now(), null, "N", null);
        c.setCode("CNT001");
        return c;
    }

    private static Categoria categoria(TipoCategoria tipo) {
        Categoria c = new Categoria(10L, "Carro", tipo, null, null, true, OffsetDateTime.now());
        c.setCode("CAT010");
        return c;
    }

    private CriarCaixinhaUseCase criar() {
        return new CriarCaixinhaUseCase(repository, contaRepository, categoriaRepository);
    }

    private CaixinhaOrcamento criarValida(boolean recorrente, int mes) {
        return criar().executar(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("600.00"), recorrente, (short) mes, (short) 2026);
    }

    @Test
    void criar_salvaCaixinhaAtivaNaContaEscolhida() {
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, true)));
        when(categoriaRepository.buscarPorIdECode(10L, "CAT010")).thenReturn(Optional.of(categoria(TipoCategoria.GASTO)));
        when(repository.listarPorUsuario(1L)).thenReturn(List.of());
        when(repository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        CaixinhaOrcamento c = criarValida(true, 12);

        assertThat(c.isAtiva()).isTrue();
        assertThat(c.getContaId()).isEqualTo(1L);
        assertThat(c.getCode()).hasSize(6);
    }

    @Test
    void criar_contaDeOutroUsuario_respondeComoInexistente() {
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 99L, true)));

        assertThatThrownBy(() -> criarValida(true, 12)).isInstanceOf(RecursoNaoEncontradoException.class);
        verify(repository, never()).salvar(any());
    }

    @Test
    void criar_contaInativa_eRecusada() {
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, false)));

        assertThatThrownBy(() -> criarValida(true, 12))
                .isInstanceOf(CaixinhaInvalidaException.class).hasMessageContaining("inativa");
    }

    @Test
    void criar_categoriaDeReceita_eRecusada() {
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, true)));
        when(categoriaRepository.buscarPorIdECode(10L, "CAT010")).thenReturn(Optional.of(categoria(TipoCategoria.RECEITA)));

        assertThatThrownBy(() -> criarValida(true, 12))
                .isInstanceOf(CaixinhaInvalidaException.class).hasMessageContaining("despesa");
    }

    @Test
    void criar_valorZero_eRecusado() {
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, true)));
        when(categoriaRepository.buscarPorIdECode(10L, "CAT010")).thenReturn(Optional.of(categoria(TipoCategoria.GASTO)));

        assertThatThrownBy(() -> criar().executar(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                BigDecimal.ZERO, true, (short) 12, (short) 2026))
                .isInstanceOf(CaixinhaInvalidaException.class);
    }

    @Test
    void criar_segundaRecorrenteNaMesmaContaECategoria_eRecusada() {
        CaixinhaOrcamento existente = new CaixinhaOrcamento(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("300.00"), true, (short) 1, (short) 2026);
        existente.setId(5L);
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, true)));
        when(categoriaRepository.buscarPorIdECode(10L, "CAT010")).thenReturn(Optional.of(categoria(TipoCategoria.GASTO)));
        when(repository.listarPorUsuario(1L)).thenReturn(List.of(existente));

        assertThatThrownBy(() -> criarValida(true, 12))
                .isInstanceOf(CaixinhaInvalidaException.class).hasMessageContaining("recorrente");
    }

    @Test
    void criar_caixinhaDoMesJuntoDeUmaRecorrente_ePermitida() {
        CaixinhaOrcamento existente = new CaixinhaOrcamento(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("300.00"), true, (short) 1, (short) 2026);
        existente.setId(5L);
        when(contaRepository.buscarPorIdECode(1L, "CNT001")).thenReturn(Optional.of(conta(1L, 1L, true)));
        when(categoriaRepository.buscarPorIdECode(10L, "CAT010")).thenReturn(Optional.of(categoria(TipoCategoria.GASTO)));
        when(repository.listarPorUsuario(1L)).thenReturn(List.of(existente));
        when(repository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(criarValida(false, 12).isRecorrente()).isFalse();
    }

    @Test
    void atualizar_caixinhaDeOutroUsuario_respondeComoInexistente() {
        CaixinhaOrcamento alheia = new CaixinhaOrcamento(99L, "USR099", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("300.00"), true, (short) 1, (short) 2026);
        when(repository.buscarPorIdECode(5L, "CXA001")).thenReturn(Optional.of(alheia));

        assertThatThrownBy(() -> new AtualizarCaixinhaUseCase(repository, contaRepository, categoriaRepository)
                .executar(1L, 5L, "CXA001", 1L, "CNT001", 10L, "CAT010",
                        new BigDecimal("700.00"), true, (short) 1, (short) 2026, true))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    @Test
    void desativar_marcaComoInativaSemApagar() {
        CaixinhaOrcamento c = new CaixinhaOrcamento(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("300.00"), true, (short) 1, (short) 2026);
        when(repository.buscarPorIdECode(5L, c.getCode())).thenReturn(Optional.of(c));

        new DesativarCaixinhaUseCase(repository).executar(1L, 5L, c.getCode());

        assertThat(c.isAtiva()).isFalse();
        verify(repository).salvar(c);
    }

    @Test
    void resumo_semConta_usaTodasAsContasAtivasDoUsuario() {
        Clock dezembro = Clock.fixed(Instant.parse("2026-12-15T12:00:00Z"), ZoneId.of("America/Sao_Paulo"));
        CaixinhaOrcamento c = new CaixinhaOrcamento(1L, "USR001", 1L, "CNT001", 10L, "CAT010",
                new BigDecimal("600.00"), true, (short) 12, (short) 2026);
        when(contaRepository.listarPorUsuario(1L)).thenReturn(List.of(conta(1L, 1L, true), conta(2L, 1L, false)));
        when(repository.listarPorUsuario(1L)).thenReturn(List.of(c));
        when(transacaoRepository.listarPorUsuarioNoPeriodoComCategoriaEConta(
                1L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31))).thenReturn(List.of());
        when(categoriaRepository.buscarPorId(10L)).thenReturn(Optional.of(categoria(TipoCategoria.GASTO)));

        ResumoCaixinhas r = new BuscarResumoCaixinhasUseCase(repository, contaRepository,
                transacaoRepository, categoriaRepository, dezembro).executar(1L, 12, 2026, null, null);

        assertThat(r.contas()).hasSize(1);
        assertThat(r.mesEncerrado()).isFalse();
        assertThat(r.saldoLivre()).isEqualByComparingTo("400.00");
    }

    @Test
    void resumo_mesInvalido_eRecusado() {
        assertThatThrownBy(() -> new BuscarResumoCaixinhasUseCase(repository, contaRepository,
                transacaoRepository, categoriaRepository).executar(1L, 13, 2026, null, null))
                .isInstanceOf(CaixinhaInvalidaException.class);
    }
}
