package com.enterprise.gustadev.fintech_app.domain.meta.port;

import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;

import java.util.List;
import java.util.Optional;

public interface MovimentoMetaRepositoryPort {
    MovimentoMeta salvar(MovimentoMeta movimento);
    Optional<MovimentoMeta> buscarPorIdECode(Long id, String code);
    /** Do mais antigo para o mais novo. */
    List<MovimentoMeta> listarPorMeta(Long metaId);
}
