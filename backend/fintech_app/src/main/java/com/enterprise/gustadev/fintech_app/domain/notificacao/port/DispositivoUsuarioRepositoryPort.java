package com.enterprise.gustadev.fintech_app.domain.notificacao.port;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;

import java.util.List;
import java.util.Optional;

public interface DispositivoUsuarioRepositoryPort {
    DispositivoUsuario salvar(DispositivoUsuario dispositivo);
    List<DispositivoUsuario> listarAtivosPorUsuario(Long usuarioId);
    Optional<DispositivoUsuario> buscarPorToken(String fcmToken);
    void desativarPorToken(String fcmToken);
}
