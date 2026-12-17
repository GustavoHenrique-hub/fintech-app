package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Schema(description = "Aporte ou resgate avulso. No resgate, a justificativa é obrigatória e a conta de destino " +
        "é opcional (padrão: a conta da meta).")
public record ValorMetaRequestDTO(
        @NotNull @Positive @Digits(integer = 13, fraction = 2) BigDecimal valor,
        @Size(max = 280, message = "A justificativa pode ter até 280 caracteres") String justificativa,
        Long contaDestinoId,
        String contaDestinoCode
) {
}
