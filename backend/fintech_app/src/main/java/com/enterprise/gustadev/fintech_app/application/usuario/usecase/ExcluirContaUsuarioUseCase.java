package com.enterprise.gustadev.fintech_app.application.usuario.usecase;

import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SenhaEncoder;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;

import java.time.LocalDateTime;
import java.util.UUID;

public class ExcluirContaUsuarioUseCase {

    private final UsuarioRepositoryPort usuarioRepository;
    private final SessaoTokenRepositoryPort sessaoRepository;
    private final SenhaEncoder senhaEncoder;

    public ExcluirContaUsuarioUseCase(UsuarioRepositoryPort usuarioRepository,
                                      SessaoTokenRepositoryPort sessaoRepository,
                                      SenhaEncoder senhaEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.sessaoRepository = sessaoRepository;
        this.senhaEncoder = senhaEncoder;
    }

    public void executar(Long usuarioId, String senhaAtual) {
        Usuario usuario = usuarioRepository.buscarPorId(usuarioId)
                .filter(u -> !u.estaExcluido())
                .orElseThrow(() -> new UsuarioInvalidoException("Usuario nao encontrado"));

        if (senhaAtual == null || senhaAtual.isBlank() || !senhaEncoder.matches(senhaAtual, usuario.getSenha())) {
            throw new CredenciaisInvalidasException("Senha atual incorreta");
        }

        String senhaInutilizavel = senhaEncoder.encode(UUID.randomUUID().toString() + UUID.randomUUID());
        usuario.anonimizar(senhaInutilizavel, LocalDateTime.now());

        usuarioRepository.salvar(usuario);
        sessaoRepository.deletarPorUsuarioId(usuarioId);
    }
}
