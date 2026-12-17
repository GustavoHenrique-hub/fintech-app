package com.enterprise.gustadev.fintech_app.application.notificacao.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.AposCommit;
import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DespachanteNotificacaoUrgentePort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;

public class CriarNotificacaoUseCase {

    private final NotificacaoRepositoryPort repository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final DespachanteNotificacaoUrgentePort despachanteUrgente;

    public CriarNotificacaoUseCase(NotificacaoRepositoryPort repository,
                                   UsuarioRepositoryPort usuarioRepository) {
        this(repository, usuarioRepository, null);
    }

    public CriarNotificacaoUseCase(NotificacaoRepositoryPort repository,
                                   UsuarioRepositoryPort usuarioRepository,
                                   DespachanteNotificacaoUrgentePort despachanteUrgente) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.despachanteUrgente = despachanteUrgente;
    }

    public Notificacao executar(Notificacao notificacao) {
        if (notificacao.getUsuarioCode() == null || notificacao.getUsuarioCode().isBlank()) {
            Usuario usuario = usuarioRepository.buscarPorId(notificacao.getUsuarioId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Usuário não encontrado: " + notificacao.getUsuarioId()));
            notificacao.setUsuarioCode(usuario.getUsuarioCode());
        }
        Notificacao salva = repository.salvar(notificacao);

        if (salva.isImportante() && !salva.isEnviada() && despachanteUrgente != null && salva.getId() != null) {
            Long id = salva.getId();
            AposCommit.executar(() -> despachanteUrgente.despacharAssincrono(id));
        }

        return salva;
    }
}
