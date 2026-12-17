package com.enterprise.gustadev.fintech_app.application.auth.usecase;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;

public class LogoutUseCase {

    private final SessaoTokenRepositoryPort sessaoRepository;

    public LogoutUseCase(SessaoTokenRepositoryPort sessaoRepository) {
        this.sessaoRepository = sessaoRepository;
    }

    /** Recebe o token bruto (do header) e apaga a sessão pelo hash. */
    public void executar(String tokenBruto) {
        if (tokenBruto == null || tokenBruto.isBlank()) return;
        sessaoRepository.deletarPorToken(SessaoToken.hash(tokenBruto));
    }
}
