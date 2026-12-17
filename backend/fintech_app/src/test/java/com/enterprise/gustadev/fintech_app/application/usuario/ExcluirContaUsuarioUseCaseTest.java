package com.enterprise.gustadev.fintech_app.application.usuario;

import com.enterprise.gustadev.fintech_app.application.usuario.usecase.ExcluirContaUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExcluirContaUsuarioUseCaseTest {

    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    @Mock
    private SessaoTokenRepositoryPort sessaoRepository;

    @Mock
    private SenhaEncoder senhaEncoder;

    @InjectMocks
    private ExcluirContaUsuarioUseCase useCase;

    private Usuario usuarioAtivo(Long id) {
        return new Usuario(
                id,
                "12345",
                "12345678901",
                "GUSTAVO SILVA",
                "gustavo@example.com",
                "$2a$10$hashAtual",
                "11999998888",
                987654321L,
                5511999998888L,
                true,
                LocalDate.of(1995, 5, 10)
        );
    }

    @Test
    void executar_deveAnonimizarDadosSalvarUsuarioERevogarSessoes_quandoSenhaValida() {
        Long usuarioId = 42L;
        Usuario usuario = usuarioAtivo(usuarioId);

        when(usuarioRepository.buscarPorId(usuarioId)).thenReturn(Optional.of(usuario));
        when(senhaEncoder.matches("Senha@123", "$2a$10$hashAtual")).thenReturn(true);
        when(senhaEncoder.encode(anyString())).thenReturn("$2a$10$hashInutilizavel");
        when(usuarioRepository.salvar(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

        useCase.executar(usuarioId, "Senha@123");

        assertThat(usuario.getNome()).isEqualTo("USUARIO EXCLUIDO");
        assertThat(usuario.getEmail()).startsWith("deleted_42_").endsWith("@deleted.finsight.local");
        assertThat(usuario.getCpf()).isEqualTo("DEL00000042");
        assertThat(usuario.getSenha()).isEqualTo("$2a$10$hashInutilizavel");
        assertThat(usuario.getTelefone()).isNull();
        assertThat(usuario.getTelegramChatID()).isNull();
        assertThat(usuario.getWhatsappChatID()).isNull();
        assertThat(usuario.getEmailVerificado()).isFalse();
        assertThat(usuario.getExcluidoEm()).isNotNull();
        assertThat(usuario.estaExcluido()).isTrue();

        verify(usuarioRepository).salvar(usuario);
        verify(sessaoRepository).deletarPorUsuarioId(usuarioId);
    }

    @Test
    void executar_deveLancarCredenciaisInvalidas_quandoSenhaIncorreta() {
        Long usuarioId = 42L;
        Usuario usuario = usuarioAtivo(usuarioId);

        when(usuarioRepository.buscarPorId(usuarioId)).thenReturn(Optional.of(usuario));
        when(senhaEncoder.matches("SenhaErrada", "$2a$10$hashAtual")).thenReturn(false);

        assertThatThrownBy(() -> useCase.executar(usuarioId, "SenhaErrada"))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessage("Senha atual incorreta");

        assertThat(usuario.estaExcluido()).isFalse();
        verify(usuarioRepository, never()).salvar(any());
        verify(sessaoRepository, never()).deletarPorUsuarioId(anyLong());
    }

    @Test
    void executar_deveLancarCredenciaisInvalidas_quandoSenhaAtualEmBranco() {
        Long usuarioId = 42L;
        Usuario usuario = usuarioAtivo(usuarioId);

        when(usuarioRepository.buscarPorId(usuarioId)).thenReturn(Optional.of(usuario));

        assertThatThrownBy(() -> useCase.executar(usuarioId, "   "))
                .isInstanceOf(CredenciaisInvalidasException.class)
                .hasMessage("Senha atual incorreta");

        verify(senhaEncoder, never()).matches(anyString(), anyString());
        verify(usuarioRepository, never()).salvar(any());
        verify(sessaoRepository, never()).deletarPorUsuarioId(anyLong());
    }

    @Test
    void executar_deveLancarUsuarioInvalido_quandoUsuarioNaoEncontrado() {
        when(usuarioRepository.buscarPorId(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> useCase.executar(99L, "Senha@123"))
                .isInstanceOf(UsuarioInvalidoException.class)
                .hasMessage("Usuario nao encontrado");

        verify(usuarioRepository, never()).salvar(any());
        verify(sessaoRepository, never()).deletarPorUsuarioId(anyLong());
    }

    @Test
    void executar_deveLancarUsuarioInvalido_quandoUsuarioJaExcluido() {
        Long usuarioId = 42L;
        Usuario jaExcluido = new Usuario(
                usuarioId,
                "12345",
                "DEL00000042",
                "USUARIO EXCLUIDO",
                "deleted_42_abcdef12@deleted.finsight.local",
                "$2a$10$hashInutilizavel",
                null,
                null,
                null,
                false,
                LocalDate.of(1995, 5, 10),
                LocalDateTime.now().minusDays(1)
        );

        when(usuarioRepository.buscarPorId(usuarioId)).thenReturn(Optional.of(jaExcluido));

        assertThatThrownBy(() -> useCase.executar(usuarioId, "Senha@123"))
                .isInstanceOf(UsuarioInvalidoException.class)
                .hasMessage("Usuario nao encontrado");

        verify(senhaEncoder, never()).matches(anyString(), anyString());
        verify(usuarioRepository, never()).salvar(any());
        verify(sessaoRepository, never()).deletarPorUsuarioId(anyLong());
    }
}
