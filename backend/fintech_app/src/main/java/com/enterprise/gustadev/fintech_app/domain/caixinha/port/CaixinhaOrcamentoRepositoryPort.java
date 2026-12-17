package com.enterprise.gustadev.fintech_app.domain.caixinha.port;

import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;

import java.util.List;
import java.util.Optional;

public interface CaixinhaOrcamentoRepositoryPort {
    CaixinhaOrcamento salvar(CaixinhaOrcamento caixinha);
    Optional<CaixinhaOrcamento> buscarPorIdECode(Long id, String code);
    /** Todas as caixinhas do usuário, ativas e inativas. */
    List<CaixinhaOrcamento> listarPorUsuario(Long usuarioId);
    /** Caixinhas ativas com débito automático ligado, de todos os usuários (rotina da meia-noite). */
    List<CaixinhaOrcamento> listarComDebitoAutomatico();
}
