package com.enterprise.gustadev.fintech_app.domain.analiseia.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Snapshot agregado e sem dados pessoais sensíveis das finanças de um usuário
 * em um período, enviado ao modelo de IA para gerar o diagnóstico financeiro.
 */
public record ContextoFinanceiroUsuario(
        LocalDate inicio,
        LocalDate fim,
        String escopo,
        int quantidadeContas,
        int quantidadeTransacoes,
        int pendentesRevisao,
        BigDecimal totalReceitas,
        BigDecimal totalGastos,
        BigDecimal sobraPeriodo,
        BigDecimal taxaPoupancaPct,
        BigDecimal receitasPeriodoAnterior,
        BigDecimal gastosPeriodoAnterior,
        BigDecimal saldoDisponivelTotal,
        BigDecimal saldoEconomiasTotal,
        BigDecimal aportesEconomiasPeriodo,
        BigDecimal resgatesEconomiasPeriodo,
        List<CategoriaResumo> gastosPorCategoria,
        List<CategoriaResumo> receitasPorCategoria,
        List<LancamentoDestaque> maioresGastos
) {
    public record CategoriaResumo(
            String nome,
            BigDecimal total,
            BigDecimal percentual,
            int quantidade
    ) {}

    public record LancamentoDestaque(
            String descricao,
            String categoria,
            BigDecimal valor,
            LocalDate data
    ) {}

    public boolean semMovimentacao() {
        return quantidadeTransacoes == 0
                && aportesEconomiasPeriodo.compareTo(BigDecimal.ZERO) == 0
                && resgatesEconomiasPeriodo.compareTo(BigDecimal.ZERO) == 0
                && saldoEconomiasTotal.compareTo(BigDecimal.ZERO) == 0;
    }
}
