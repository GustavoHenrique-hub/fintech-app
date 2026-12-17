package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import java.math.BigDecimal;

/**
 * Saldo de uma conta depois de descontar as reservas das caixinhas ligadas a ela.
 *
 * @param saldoAtual     saldo disponível da conta (sem o sub-saldo de economias)
 * @param totalReservado soma da reserva restante das caixinhas desta conta
 * @param saldoLivre     {@code saldoAtual - totalReservado} — pode ficar negativo
 */
public record ResumoContaCaixinhas(
        Long contaId,
        String contaCode,
        Long bancoId,
        String bancoCode,
        BigDecimal saldoAtual,
        BigDecimal totalReservado,
        BigDecimal saldoLivre
) {}
