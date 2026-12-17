package com.enterprise.gustadev.fintech_app.domain.meta.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** Regras de leitura da meta: puras, sem I/O, testadas isoladamente. */
public final class CalculadoraMeta {

    /** Quantos meses o histórico do card mostra, no máximo. */
    public static final int MESES_NO_HISTORICO = 24;
    private static final BigDecimal CEM = new BigDecimal("100");

    private CalculadoraMeta() {
    }

    /** O depósito mensal que vale para a competência, se houver. */
    public static Optional<MovimentoMeta> depositoValido(List<MovimentoMeta> movimentos, YearMonth competencia) {
        String chave = competencia.toString();
        return movimentos.stream()
                .filter(MovimentoMeta::isDepositoMensalValido)
                .filter(m -> chave.equals(m.getCompetencia()))
                .findFirst();
    }

    public static EstadoCompetenciaMeta estadoDo(Meta meta, List<MovimentoMeta> movimentos,
                                                 YearMonth competencia, LocalDate hoje) {
        YearMonth atual = YearMonth.from(hoje);
        Optional<MovimentoMeta> deposito = depositoValido(movimentos, competencia);
        if (deposito.isPresent()) {
            return deposito.get().isAutomatico()
                    ? EstadoCompetenciaMeta.DEPOSITADO_AUTO : EstadoCompetenciaMeta.DEPOSITADO;
        }
        String chave = competencia.toString();
        boolean revogado = movimentos.stream().anyMatch(m -> m.getTipo() == TipoMovimentoMeta.DEPOSITO_MENSAL
                && m.getRevogadoEm() != null && chave.equals(m.getCompetencia()));
        if (revogado) return EstadoCompetenciaMeta.REVOGADO;
        if (competencia.isBefore(atual)) return EstadoCompetenciaMeta.PULADO;
        if (meta.getStatus() == StatusMeta.PAUSADA) return EstadoCompetenciaMeta.PAUSADO;
        if (meta.getStatus() == StatusMeta.ATIVA
                && !competencia.isBefore(meta.inicioAutomatico())
                && hoje.getDayOfMonth() >= meta.getDiaDeposito()) {
            return EstadoCompetenciaMeta.ATRASADO;
        }
        return EstadoCompetenciaMeta.PENDENTE;
    }

    /** Revogações feitas na meta dentro do mês corrente (limite: {@link Meta#MAX_REVOGACOES_POR_MES}). */
    public static long revogacoesNoMes(List<MovimentoMeta> movimentos, LocalDate hoje) {
        YearMonth atual = YearMonth.from(hoje);
        return movimentos.stream()
                .filter(m -> m.getTipo() == TipoMovimentoMeta.REVOGACAO)
                .filter(m -> m.getCriadoEm() != null
                        && YearMonth.from(m.getCriadoEm().atZoneSameInstant(Meta.FUSO)).equals(atual))
                .count();
    }

    public static ResumoMeta resumir(Meta meta, List<MovimentoMeta> movimentos, LocalDate hoje) {
        YearMonth atual = YearMonth.from(hoje);
        YearMonth inicio = meta.inicio();
        YearMonth primeiro = atual.minusMonths(MESES_NO_HISTORICO - 1L);
        if (primeiro.isBefore(inicio)) primeiro = inicio;

        List<CompetenciaMeta> competencias = new ArrayList<>();
        for (YearMonth m = primeiro; !m.isAfter(atual); m = m.plusMonths(1)) {
            EstadoCompetenciaMeta estado = estadoDo(meta, movimentos, m, hoje);
            Optional<MovimentoMeta> dep = depositoValido(movimentos, m);
            competencias.add(new CompetenciaMeta(m, estado,
                    dep.map(MovimentoMeta::getValor).orElse(null),
                    dep.map(MovimentoMeta::getId).orElse(null),
                    dep.map(MovimentoMeta::getCode).orElse(null)));
        }
        competencias.sort(Comparator.comparing(CompetenciaMeta::competencia));

        EstadoCompetenciaMeta estadoAtual = estadoDo(meta, movimentos, atual, hoje);
        boolean mesDepositado = estadoAtual == EstadoCompetenciaMeta.DEPOSITADO
                || estadoAtual == EstadoCompetenciaMeta.DEPOSITADO_AUTO;
        boolean podeMarcar = meta.getStatus() == StatusMeta.ATIVA && !mesDepositado
                && meta.valorDoDepositoMensal().signum() > 0;

        int meses = meta.mesesRestantes();
        YearMonth proximo = mesDepositado || meta.getStatus() != StatusMeta.ATIVA ? atual.plusMonths(1) : atual;
        YearMonth previsao = meses > 0 ? proximo.plusMonths(meses - 1L) : null;
        BigDecimal paraPrazo = meta.valorMensalParaOPrazo(proximo);
        Boolean noPrazo = meta.getDataLimite() == null ? null
                : previsao == null || !previsao.isAfter(YearMonth.from(meta.getDataLimite()));

        BigDecimal percentual = meta.getValorGuardado().multiply(CEM)
                .divide(meta.getValorAlvo(), 1, RoundingMode.HALF_UP).min(CEM);
        int revogacoesRestantes = (int) Math.max(0, Meta.MAX_REVOGACOES_POR_MES - revogacoesNoMes(movimentos, hoje));

        return new ResumoMeta(meta, estadoAtual, podeMarcar, meta.valorDoDepositoMensal(), percentual,
                meses, previsao, paraPrazo, noPrazo, revogacoesRestantes, competencias);
    }
}
