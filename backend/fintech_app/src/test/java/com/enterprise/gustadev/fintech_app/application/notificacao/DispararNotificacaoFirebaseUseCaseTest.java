package com.enterprise.gustadev.fintech_app.application.notificacao;

import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.DispararNotificacaoFirebaseUseCase;
import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanalNotificacao;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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

    private DispararNotificacaoFirebaseUseCase useCase;

    @BeforeEach
    void setUp() {
        useCase = new DispararNotificacaoFirebaseUseCase(
                notificacaoRepository, usuarioRepository, enviadorPush, enviadorEmail);
    }

    @Test
    void deveDispararPushEEmailSimultaneamenteParaUsuario() {
        Usuario u = new Usuario(1L, "USR001", null, "Gustavo", "gustavo@teste.com", "hash",
                null, null, null, true, LocalDate.of(2000, 1, 1));
        when(usuarioRepository.buscarPorId(1L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));
        when(enviadorPush.enviarParaUsuario(eq(1L), anyString(), anyString(), anyMap())).thenReturn(1);

        useCase.notificarUsuario(
                1L, "USR001", "CAIXINHA_DEBITO_AUTOMATICO",
                "Débito automático da caixinha",
                "Sua reserva mensal da caixinha Reserva de Emergência foi debitada automaticamente.",
                Map.of("route", "/metas")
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
    void deveProcessarNotificacoesPendentesNaFila() {
        Usuario u = new Usuario(2L, "USR002", null, "Maria", "maria@teste.com", "hash",
                null, null, null, true, LocalDate.of(1998, 5, 10));
        Notificacao pendente = new Notificacao(2L, "USR002", CanalNotificacao.email,
                "CAIXINHA_DEBITO_AUTOMATICO", "Caixinha debitada", "Valor transferido para sua meta.");

        when(notificacaoRepository.listarNaoEnviadas()).thenReturn(List.of(pendente));
        when(usuarioRepository.buscarPorId(2L)).thenReturn(Optional.of(u));
        when(notificacaoRepository.salvar(any())).thenAnswer(inv -> inv.getArgument(0));

        int processadas = useCase.processarPendentes();

        assertEquals(1, processadas);
        assertTrue(pendente.isEnviada());
        assertNotNull(pendente.getEnviadaEm());
        verify(enviadorEmail, times(1)).enviarEmail(eq("maria@teste.com"), eq("Caixinha debitada"), anyString(), anyString());
    }
}
