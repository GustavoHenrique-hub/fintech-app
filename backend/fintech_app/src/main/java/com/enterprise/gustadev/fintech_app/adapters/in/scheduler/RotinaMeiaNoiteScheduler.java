package com.enterprise.gustadev.fintech_app.adapters.in.scheduler;

import com.enterprise.gustadev.fintech_app.application.rotina.RotinaMeiaNoite;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Dispara a rotina todo dia às 00:00 no horário de Brasília (RN-ROT-01). Desligue com
 * {@code app.rotina.meia-noite.enabled=false}, por exemplo numa segunda instância do backend:
 * a rotina é idempotente, mas não tem trava distribuída entre instâncias.
 */
@Component
@ConditionalOnProperty(name = "app.rotina.meia-noite.enabled", havingValue = "true", matchIfMissing = true)
public class RotinaMeiaNoiteScheduler {

    private final RotinaMeiaNoite rotina;

    public RotinaMeiaNoiteScheduler(RotinaMeiaNoite rotina) {
        this.rotina = rotina;
    }

    @Scheduled(cron = "${app.rotina.meia-noite.cron:0 0 0 * * *}", zone = "America/Sao_Paulo")
    public void executar() {
        rotina.executar(LocalDate.now(Meta.FUSO));
    }
}
