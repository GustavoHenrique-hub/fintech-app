package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import java.math.BigDecimal;

/**
 * Situação de uma caixinha num mês.
 *
 * @param valorGasto            despesas já efetivadas na categoria, na conta da caixinha
 * @param gastoPendenteRevisao  despesas importadas ainda não confirmadas (informativo: ainda
 *                              não saíram do saldo, então a reserva continua cobrindo esse valor)
 * @param reservaRestante       {@code max(0, planejado - gasto)}; zero em mês já encerrado
 * @param valorExcedente        {@code max(0, gasto - planejado)}: quanto estourou
 * @param percentualConsumido   {@code gasto / planejado * 100}, pode passar de 100
 */
public record ResumoCaixinha(
        CaixinhaOrcamento caixinha,
        String categoriaNome,
        String categoriaIcone,
        String categoriaCorHex,
        BigDecimal valorPlanejado,
        BigDecimal valorGasto,
        BigDecimal gastoPendenteRevisao,
        BigDecimal reservaRestante,
        BigDecimal valorExcedente,
        BigDecimal percentualConsumido,
        StatusCaixinha status
) {}
