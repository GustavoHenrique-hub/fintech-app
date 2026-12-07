package com.enterprise.gustadev.fintech_app.adapters.in.web.transacao.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * {@code valor}: no máximo 2 casas decimais e 13 dígitos inteiros — o mesmo
 * {@code NUMERIC(15,2)} da coluna. Sem isso o banco arredondaria em silêncio
 * (R$ 0,001 viraria R$ 0,00) ou estouraria a coluna com erro 500.
 */
public record TransacaoRequestDTO(
        @NotNull Long contaId,
        @NotBlank @Size(max = 6) String contaCode,
        @Size(max = 1000) String descricao,
        @NotNull
        @Digits(integer = 13, fraction = 2)
        @DecimalMin("-9999999999999.99") @DecimalMax("9999999999999.99")
        BigDecimal valor,
        @NotNull LocalDate dataTransacao,
        @NotNull Long categoriaId,
        @NotBlank @Size(max = 6) String categoriaCode,
        @Size(max = 255) String estabelecimento,
        @NotBlank String origem,
        @Size(max = 1000) String observacao
) {}
