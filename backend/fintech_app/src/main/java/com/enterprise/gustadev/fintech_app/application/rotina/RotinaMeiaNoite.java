package com.enterprise.gustadev.fintech_app.application.rotina;

import com.enterprise.gustadev.fintech_app.application.caixinha.usecase.DebitarCaixinhaAutomaticoUseCase;
import com.enterprise.gustadev.fintech_app.application.meta.usecase.RotinaMetasUseCase;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import com.enterprise.gustadev.fintech_app.domain.caixinha.port.CaixinhaOrcamentoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.port.MetaRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDate;
import java.util.EnumMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Rotina da meia-noite (RN-ROT-01 a 07): metas primeiro (fechamento de mês e depósito
 * automático), depois o débito automático das caixinhas de gasto fixo.
 *
 * <p>Idempotente: rodar duas vezes no mesmo dia não duplica nada (depósito único por mês na
 * meta; competência marcada na caixinha). Usa "dia ≤ hoje", então recupera os dias em que o
 * servidor ficou fora do ar dentro do mês. A falha de um item não interrompe os outros.
 */
public class RotinaMeiaNoite {

    private static final Logger log = LoggerFactory.getLogger(RotinaMeiaNoite.class);

    private final MetaRepositoryPort metaRepository;
    private final CaixinhaOrcamentoRepositoryPort caixinhaRepository;
    private final RotinaMetasUseCase rotinaMetas;
    private final DebitarCaixinhaAutomaticoUseCase debitarCaixinha;
    /** Impede duas execuções simultâneas na mesma instância (agendada + manual). */
    private final AtomicBoolean rodando = new AtomicBoolean(false);

    public RotinaMeiaNoite(MetaRepositoryPort metaRepository, CaixinhaOrcamentoRepositoryPort caixinhaRepository,
                           RotinaMetasUseCase rotinaMetas, DebitarCaixinhaAutomaticoUseCase debitarCaixinha) {
        this.metaRepository = metaRepository;
        this.caixinhaRepository = caixinhaRepository;
        this.rotinaMetas = rotinaMetas;
        this.debitarCaixinha = debitarCaixinha;
    }

    public record Relatorio(LocalDate dia, Map<RotinaMetasUseCase.Resultado, Integer> metas,
                            Map<DebitarCaixinhaAutomaticoUseCase.Resultado, Integer> caixinhas, int falhas) {
    }

    public Relatorio executar(LocalDate hoje) {
        if (!rodando.compareAndSet(false, true)) {
            log.warn("Rotina da meia-noite já está em execução; pedido de {} ignorado", hoje);
            return new Relatorio(hoje, Map.of(), Map.of(), 0);
        }
        try {
            long inicio = System.currentTimeMillis();
            Map<RotinaMetasUseCase.Resultado, Integer> metas = new EnumMap<>(RotinaMetasUseCase.Resultado.class);
            Map<DebitarCaixinhaAutomaticoUseCase.Resultado, Integer> caixinhas =
                    new EnumMap<>(DebitarCaixinhaAutomaticoUseCase.Resultado.class);
            int falhas = 0;

            for (Meta meta : metaRepository.listarAbertas()) {
                try {
                    metas.merge(rotinaMetas.processar(meta.getId(), meta.getCode(), hoje), 1, Integer::sum);
                } catch (RuntimeException e) {
                    falhas++;
                    log.error("Rotina: falha na meta {} ({}): {}", meta.getId(), meta.getCode(), e.getMessage());
                }
            }
            for (CaixinhaOrcamento caixinha : caixinhaRepository.listarComDebitoAutomatico()) {
                try {
                    caixinhas.merge(debitarCaixinha.processar(caixinha.getId(), caixinha.getCode(), hoje), 1, Integer::sum);
                } catch (RuntimeException e) {
                    falhas++;
                    log.error("Rotina: falha na caixinha {} ({}): {}", caixinha.getId(), caixinha.getCode(), e.getMessage());
                }
            }
            log.info("Rotina da meia-noite de {}: metas={} caixinhas={} falhas={} em {} ms",
                    hoje, metas, caixinhas, falhas, System.currentTimeMillis() - inicio);
            return new Relatorio(hoje, metas, caixinhas, falhas);
        } finally {
            rodando.set(false);
        }
    }
}
