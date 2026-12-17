package com.enterprise.gustadev.fintech_app.domain.meta.port;

import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;

import java.util.List;
import java.util.Optional;

public interface MetaRepositoryPort {
    Meta salvar(Meta meta);
    /** Dentro de uma transação de escrita, trava a linha: dois depósitos simultâneos não passam juntos. */
    Optional<Meta> buscarPorIdECode(Long id, String code);
    /** Todas as metas do usuário, inclusive encerradas. */
    List<Meta> listarPorUsuario(Long usuarioId);
    /** Metas ATIVA ou PAUSADA de todos os usuários, para a rotina da meia-noite. */
    List<Meta> listarAbertas();
}
