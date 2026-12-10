package com.enterprise.gustadev.fintech_app.application.meta.usecase;

import com.enterprise.gustadev.fintech_app.application.meta.RegrasMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.CalculadoraMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.ResumoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MovimentoMetaRepositoryPort;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

public class ConsultarMetasUseCase {

    private final MetaRepositoryPort metaRepository;
    private final MovimentoMetaRepositoryPort movimentoRepository;
    private final Clock clock;

    public ConsultarMetasUseCase(MetaRepositoryPort metaRepository, MovimentoMetaRepositoryPort movimentoRepository,
                                 Clock clock) {
        this.metaRepository = metaRepository;
        this.movimentoRepository = movimentoRepository;
        this.clock = clock;
    }

    public record DetalheMeta(ResumoMeta resumo, List<MovimentoMeta> movimentos) {
    }

    /** Metas do usuário para a seção da tela inicial. Encerradas só quando pedidas. */
    public List<ResumoMeta> listar(Long usuarioId, boolean incluirEncerradas) {
        LocalDate hoje = hoje();
        return metaRepository.listarPorUsuario(usuarioId).stream()
                .filter(m -> incluirEncerradas || m.getStatus() != StatusMeta.ENCERRADA)
                .map(m -> CalculadoraMeta.resumir(m, movimentoRepository.listarPorMeta(m.getId()), hoje))
                .toList();
    }

    public DetalheMeta detalhar(Long usuarioId, Long id, String code) {
        Meta meta = RegrasMeta.exigirMetaDoUsuario(metaRepository, usuarioId, id, code);
        List<MovimentoMeta> movimentos = movimentoRepository.listarPorMeta(meta.getId());
        return new DetalheMeta(CalculadoraMeta.resumir(meta, movimentos, hoje()), movimentos);
    }

    private LocalDate hoje() {
        return LocalDate.now(clock.withZone(Meta.FUSO));
    }
}
