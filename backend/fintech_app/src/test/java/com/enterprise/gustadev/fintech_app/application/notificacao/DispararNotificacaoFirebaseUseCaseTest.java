package com.enterprise.gustadev.fintech_app.application.notificacao;

import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.CriarNotificacaoUseCase;
import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.DispararNotificacaoFirebaseUseCase;
import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DespachanteNotificacaoUrgentePort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanalNotificacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.PrioridadeNotificacao;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DispararNotificacaoFirebaseUseCaseTest {

    @Mock private NotificacaoRepositoryPort notificacaoRepository;
    @Mock private UsuarioRepositoryPort usuarioRepository;
    @Mock private EnviadorPushPort enviadorPush;
    @Mock private EnviadorEmailPort enviadorEmail;
    @Mock private DespachanteNotificacaoUrgentePort despachanteUrgente;

    private DispararNotificacaoFirebaseUseCase useCase;

    @BeforeEach
    void setUp() {
        useCase = new DispararNotificacaoFirebaseUseCase(
                notificacaoRepository, usuarioRepository, enviadorPush, enviadorEmail);
    }

    @Test
    void deveDispararPushEEmailImediatamenteParaNotificacaoImportante() {
        Usuario u = new Usuario(1L, "USR001", null, "Gustavo", "gustavo@teste.com", "hash",
                null, null, null, true, LocalDate.of(2000, 1, 1));
        when(usuarioRepository.buscarPorId(1L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));
        when(enviadorPush.enviarParaUsuario(eq(1L), anyString(), anyString(), anyMap())).thenReturn(1);

        useCase.notificarUsuario(
                1L, "USR001", "CAIXINHA_DEBITO_AUTOMATICO",
                "Débito automático da caixinha",
                "Sua reserva mensal da caixinha Reserva de Emergência foi debitada automaticamente.",
                Map.of("route", "/metas"),
                PrioridadeNotificacao.ALTA
        );

        verify(enviadorPush, times(1)).enviarParaUsuario(
                eq(1L),
                eq("Débito automático da caixinha"),
                contains("Reserva de Emergência"),
                argThat(m -> "CAIXINHA_DEBITO_AUTOMATICO".equals(m.get("tipo")) && "/metas".equals(m.get("route")))
        );
        verify(enviadorEmail, times(1)).enviarEmail(
                eq("gustavo@teste.com"),
                eq("Débito automático da caixinha"),
                contains("Reserva de Emergência"),
                contains("FinSight")
        );
    }

    @Test
    void deveApenasEnfileirarParaRotinaHorariaQuandoPrioridadeNormal() {
        Usuario u = new Usuario(1L, "USR001", null, "Gustavo", "gustavo@teste.com", "hash",
                null, null, null, true, LocalDate.of(2000, 1, 1));
        when(usuarioRepository.buscarPorId(1L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        useCase.notificarUsuario(
                1L, "USR001", "META_CONCLUIDA",
                "Meta concluída",
                "Parabéns!",
                Map.of("route", "/metas"),
                PrioridadeNotificacao.NORMAL
        );

        verify(notificacaoRepository, times(2)).salvar(argThat(n -> !n.isEnviada()
                && n.getPrioridade() == PrioridadeNotificacao.NORMAL));
        verifyNoInteractions(enviadorPush, enviadorEmail);
    }

    @Test
    void deveProcessarNotificacoesPendentesNaFilaRespeitandoOrdemDePrioridade() {
        Usuario u = new Usuario(2L, "USR002", null, "Maria", "maria@teste.com", "hash",
                null, null, null, true, LocalDate.of(1998, 5, 10));
        Notificacao urgente = new Notificacao(2L, "USR002", CanalNotificacao.email,
                "META_DEPOSITO_SEM_SALDO", "Saldo insuficiente", "Adicione saldo.", PrioridadeNotificacao.URGENTE);
        Notificacao normal = new Notificacao(2L, "USR002", CanalNotificacao.email,
                "RESUMO_SEMANAL", "Resumo semanal", "Veja seus gastos.", PrioridadeNotificacao.NORMAL);

        when(notificacaoRepository.listarPendentesParaEnvio(DispararNotificacaoFirebaseUseCase.MAX_TENTATIVAS))
                .thenReturn(List.of(urgente, normal));
        when(usuarioRepository.buscarPorId(2L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        int processadas = useCase.processarPendentes();

        assertEquals(2, processadas);
        assertTrue(urgente.isEnviada());
        assertTrue(normal.isEnviada());
        assertNotNull(urgente.getEnviadaEm());

        InOrder ordem = inOrder(enviadorEmail);
        ordem.verify(enviadorEmail).enviarEmail(eq("maria@teste.com"), eq("Saldo insuficiente"), anyString(), anyString());
        ordem.verify(enviadorEmail).enviarEmail(eq("maria@teste.com"), eq("Resumo semanal"), anyString(), anyString());
    }

    @Test
    void naoDeveMarcarPushComoEnviadaQuandoNenhumDispositivoRecebeu() {
        Notificacao pendente = new Notificacao(3L, "USR003", CanalNotificacao.push,
                "ALERTA_IA", "Alerta", "Gastos acima da média.", PrioridadeNotificacao.ALTA);
        pendente.setId(99L);

        when(notificacaoRepository.buscarPorId(99L)).thenReturn(Optional.of(pendente));
        when(enviadorPush.enviarParaUsuario(eq(3L), anyString(), anyString(), anyMap())).thenReturn(0);
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        boolean executou = useCase.despacharPorId(99L, Map.of());

        assertTrue(executou);
        assertFalse(pendente.isEnviada());
        assertNull(pendente.getEnviadaEm());
        assertEquals(1, pendente.getTentativas());
        assertNotNull(pendente.getErro());
    }

    @Test
    void criarNotificacaoImportanteDeveAcionarFuraFilaENormalDeveAguardarFilaHoraria() {
        Usuario u = new Usuario(1L, "USR001", null, "Gustavo", "gustavo@teste.com", "hash",
                null, null, null, true, LocalDate.of(2000, 1, 1));
        when(usuarioRepository.buscarPorId(1L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> {
            Notificacao n = inv.getArgument(0);
            if (n.getId() == null) n.setId(10L);
            return n;
        });

        CriarNotificacaoUseCase criarUseCase = new CriarNotificacaoUseCase(
                notificacaoRepository, usuarioRepository, despachanteUrgente);

        Notificacao normal = new Notificacao(1L, null, CanalNotificacao.email,
                "LEMBRETE", "Lembrete", "Mensagem normal", PrioridadeNotificacao.NORMAL);
        criarUseCase.executar(normal);
        verifyNoInteractions(despachanteUrgente);

        Notificacao urgente = new Notificacao(1L, null, CanalNotificacao.email,
                "SEGURANCA", "Novo login", "Detectamos um novo acesso.", PrioridadeNotificacao.URGENTE);
        urgente.setId(20L);
        criarUseCase.executar(urgente);
        verify(despachanteUrgente, times(1)).despacharAssincrono(20L);
    }
}
