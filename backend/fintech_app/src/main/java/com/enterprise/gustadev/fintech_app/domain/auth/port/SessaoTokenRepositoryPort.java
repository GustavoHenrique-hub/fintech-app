package com.enterprise.gustadev.fintech_app.domain.auth.port;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;

import java.util.Optional;

public interface SessaoTokenRepositoryPort {
    SessaoToken salvar(SessaoToken sessao);
    Optional<SessaoToken> buscarPorToken(String token);
    void deletarPorToken(String token);
    /** Revoga todas as sessões do usuário exceto a indicada (hash) — usado na troca de senha. */
    void deletarOutrasDoUsuario(Long idUsuario, String tokenHashMantido);

    void deletarPorUsuarioId(Long usuarioId);
}
