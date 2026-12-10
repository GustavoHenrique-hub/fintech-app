package com.enterprise.gustadev.fintech_app.application.notificacao;

import com.enterprise.gustadev.fintech_app.application.notificacao.usecase.GerenciarDispositivoUsuarioUseCase;
import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** "Trocar o ID": um usuário não desliga as notificações do aparelho de outro. */
@ExtendWith(MockitoExtension.class)
class GerenciarDispositivoUsuarioUseCaseTest {

    @Mock private DispositivoUsuarioRepositoryPort repository;
    @InjectMocks private GerenciarDispositivoUsuarioUseCase useCase;

    @Test
    void remover_desativaQuandoOTokenEDoProprioUsuario() {
        when(repository.buscarPorToken("tok-1")).thenReturn(
                Optional.of(new DispositivoUsuario(10L, "tok-1", "ANDROID")));

        useCase.remover(10L, " tok-1 ");

        verify(repository).desativarPorToken("tok-1");
    }

    @Test
    void remover_ignoraTokenDeOutroUsuario() {
        when(repository.buscarPorToken("tok-vitima")).thenReturn(
                Optional.of(new DispositivoUsuario(99L, "tok-vitima", "IOS")));

        useCase.remover(10L, "tok-vitima");

        verify(repository, never()).desativarPorToken(anyString());
    }

    @Test
    void remover_ignoraTokenInexistente() {
        when(repository.buscarPorToken("nao-existe")).thenReturn(Optional.empty());

        useCase.remover(10L, "nao-existe");

        verify(repository, never()).desativarPorToken(anyString());
    }
}
