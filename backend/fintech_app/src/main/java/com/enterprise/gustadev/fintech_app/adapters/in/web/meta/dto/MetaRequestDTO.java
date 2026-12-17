package com.enterprise.gustadev.fintech_app.adapters.in.web.meta.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

@Schema(description = "Meta de economia: objetivo com valor-alvo e um valor guardado todo mês, saindo de uma conta.")
public record MetaRequestDTO(
        @Schema(description = "Conta de onde sai o dinheiro", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull Long contaId,
        @NotBlank String contaCode,
        @Schema(description = "Nome da meta", example = "Carro novo", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank @Size(min = 3, max = 60) String nome,
        @Schema(description = "Ícone (nome do lucide-react)", example = "car") @Size(max = 50) String icone,
        @Schema(description = "Cor (#RRGGBB)", example = "#7C3AED") @Size(max = 7) String corHex,
        @Schema(description = "Quanto quer juntar", example = "40000.00", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Positive @Digits(integer = 13, fraction = 2) BigDecimal valorAlvo,
        @Schema(description = "Quanto guardar por mês", example = "500.00", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Positive @Digits(integer = 13, fraction = 2) BigDecimal valorMensal,
        @Schema(description = "Dia do depósito automático (1–28)", example = "10", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Min(1) @Max(28) Integer diaDeposito,
        @Schema(description = "Data-limite opcional", example = "2028-06-30") LocalDate dataLimite
) {
}
