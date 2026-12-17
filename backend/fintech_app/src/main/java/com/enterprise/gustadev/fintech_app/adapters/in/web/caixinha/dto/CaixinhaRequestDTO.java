package com.enterprise.gustadev.fintech_app.adapters.in.web.caixinha.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

@Schema(description = "Dados de uma caixinha de orçamento: quanto o usuário planeja gastar por mês numa " +
        "categoria de despesa, saindo de uma conta escolhida por ele.")
public record CaixinhaRequestDTO(
        @Schema(description = "ID da conta de onde sai o dinheiro desta caixinha", example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull Long contaId,

        @Schema(description = "Código da conta", example = "ABC123", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String contaCode,

        @Schema(description = "ID da categoria de despesa (GASTO ou AMBOS)", example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull Long categoriaId,

        @Schema(description = "Código da categoria", example = "CAT003", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotBlank String categoriaCode,

        @Schema(description = "Valor planejado para o mês", example = "600.00",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Positive @Digits(integer = 13, fraction = 2) BigDecimal valorPlanejado,

        @Schema(description = "true: vale deste mês em diante; false: só neste mês. Padrão: true.", example = "true")
        Boolean recorrente,

        @Schema(description = "Mês de início (recorrente) ou o mês da caixinha (1–12)", example = "12",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Min(1) @Max(12) Integer mesReferencia,

        @Schema(description = "Ano de início (recorrente) ou o ano da caixinha", example = "2026",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull @Min(2000) @Max(2100) Integer anoReferencia,

        @Schema(description = "Só na atualização: false desativa, true reativa. Padrão: true.", example = "true")
        Boolean ativa,

        @Schema(description = "Gasto fixo: lança o valor planejado no dia do débito se o gasto do mês ainda não " +
                "apareceu. Só para categoria de natureza FIXO. Padrão: false.", example = "true")
        Boolean debitoAutomatico,

        @Schema(description = "Dia do débito automático (1–28). Obrigatório com debitoAutomatico=true.", example = "10")
        @Min(1) @Max(28) Integer diaDebito
) {
    public boolean debitoAutomaticoOuPadrao() {
        return debitoAutomatico != null && debitoAutomatico;
    }

    public Short diaDebitoOuNulo() {
        return diaDebito != null ? diaDebito.shortValue() : null;
    }

    public boolean recorrenteOuPadrao() {
        return recorrente == null || recorrente;
    }

    public boolean ativaOuPadrao() {
        return ativa == null || ativa;
    }
}
