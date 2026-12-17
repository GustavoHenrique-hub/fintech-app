package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import java.math.BigDecimal;
import java.util.List;

/**
 * Resumo das caixinhas de um mês, com os totais consolidados das contas consideradas.
 *
 * @param mesEncerrado {@code true} para mês anterior ao corrente: nada mais a reservar
 * @param saldoAtual   soma do saldo disponível das contas consideradas
 * @param saldoLivre   {@code saldoAtual - totalReservadoRestante}: o que realmente sobra
 */
public record ResumoCaixinhas(
        int mes,
        int ano,
        boolean mesEncerrado,
        List<ResumoCaixinha> caixinhas,
        List<ResumoContaCaixinhas> contas,
        BigDecimal totalPlanejado,
        BigDecimal totalGastoEmCaixinhas,
        BigDecimal totalReservadoRestante,
        BigDecimal totalExcedente,
        BigDecimal totalPendenteRevisao,
        BigDecimal saldoAtual,
        BigDecimal saldoLivre
) {}
