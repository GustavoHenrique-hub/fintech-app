package com.enterprise.gustadev.fintech_app.adapters.in.web.rotina;

import com.enterprise.gustadev.fintech_app.application.rotina.RotinaMeiaNoite;
import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Só em ambiente local (RN-ROT-08): roda a rotina da meia-noite na hora, para testes.
 * Desligada por padrão; liga com {@code app.rotina.endpoint-dev.enabled=true}
 * (application-dev.yaml e o docker-compose local). Nunca ligar em hml/prd.
 */
@Tag(name = "Rotina (dev)", description = "Execução manual da rotina da meia-noite. Existe só em ambiente local.")
@ConditionalOnProperty(name = "app.rotina.endpoint-dev.enabled", havingValue = "true")
@RestController
@RequestMapping("/dev/rotina-meia-noite")
public class RotinaDevController {

    private final RotinaMeiaNoite rotina;

    public RotinaDevController(RotinaMeiaNoite rotina) {
        this.rotina = rotina;
    }

    @Operation(summary = "Rodar a rotina agora", description = "Sem data, usa hoje. A data só pode ser hoje ou " +
            "um dia do mês corrente, como se a rotina rodasse naquele dia.")
    @PostMapping
    public ResponseEntity<RotinaMeiaNoite.Relatorio> executar(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        LocalDate hoje = LocalDate.now(Meta.FUSO);
        LocalDate dia = data != null ? data : hoje;
        if (!java.time.YearMonth.from(dia).equals(java.time.YearMonth.from(hoje)) || dia.isBefore(hoje.withDayOfMonth(1))) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(rotina.executar(dia));
    }
}
