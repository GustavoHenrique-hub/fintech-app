package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Revogação do depósito de um mês (ou encerramento): justificativa e, opcionalmente, outra " +
        "conta de destino quando a de origem estiver inativa.")
public record RevogarMetaRequestDTO(
        @Schema(description = "Motivo, de 10 a 280 caracteres", example = "Precisei pagar o conserto do carro")
        @NotBlank(message = "Explique o motivo") @Size(min = 10, max = 280, message = "A justificativa precisa ter de 10 a 280 caracteres") String justificativa,
        Long contaDestinoId,
        String contaDestinoCode
) {
}
