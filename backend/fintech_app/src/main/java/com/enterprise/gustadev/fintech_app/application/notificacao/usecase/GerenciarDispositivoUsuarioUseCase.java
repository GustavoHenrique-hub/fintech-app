package com.enterprise.gustadev.fintech_app.application.notificacao.usecase;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.DispositivoUsuario;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DispositivoUsuarioRepositoryPort;

import java.util.List;
import java.util.Optional;

public class GerenciarDispositivoUsuarioUseCase {

    private final DispositivoUsuarioRepositoryPort repository;

    public GerenciarDispositivoUsuarioUseCase(DispositivoUsuarioRepositoryPort repository) {
        this.repository = repository;
    }

    public DispositivoUsuario registrar(Long usuarioId, String fcmToken, String plataforma) {
        if (usuarioId == null) {
            throw new IllegalArgumentException("Usuário autenticado é obrigatório");
        }
        if (fcmToken == null || fcmToken.isBlank()) {
            throw new IllegalArgumentException("fcmToken é obrigatório");
        }
        String plat = (plataforma != null && !plataforma.isBlank()) ? plataforma.trim().toUpperCase() : "ANDROID";

        Optional<DispositivoUsuario> existente = repository.buscarPorToken(fcmToken.trim());
        if (existente.isPresent()) {
            DispositivoUsuario d = existente.get();
            d.setUsuarioId(usuarioId);
            d.setPlataforma(plat);
            d.setAtivo(true);
            return repository.salvar(d);
        }
        return repository.salvar(new DispositivoUsuario(usuarioId, fcmToken.trim(), plat));
    }

    public void remover(String fcmToken) {
        if (fcmToken == null || fcmToken.isBlank()) return;
        repository.desativarPorToken(fcmToken.trim());
    }

    public List<DispositivoUsuario> listarAtivos(Long usuarioId) {
        return repository.listarAtivosPorUsuario(usuarioId);
    }
}
