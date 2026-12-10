package com.enterprise.gustadev.fintech_app.domain.caixinha.model;

import com.enterprise.gustadev.fintech_app.domain.caixinha.exception.CaixinhaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import com.enterprise.gustadev.fintech_app.domain.transacao.model.Transacao;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.YearMonth;

/**
 * Caixinha de orçamento: quanto o usuário planeja gastar numa categoria de despesa
 * por mês, ligada à conta (e, por ela, ao banco) de onde esse dinheiro vai sair.
 *
 * <p>Não move dinheiro — diferente de {@code MovimentacaoEconomia}. Só reserva, no
 * cálculo do "Saldo Livre", o que ainda falta gastar no mês.
 *
 * <p>Vigência: {@code recorrente = true} vale de {@code mesReferencia/anoReferencia}
 * em diante; {@code false} vale só naquele mês e, no mesmo mês, prevalece sobre a
 * recorrente da mesma conta e categoria.
 */
@Getter
@Setter
public class CaixinhaOrcamento {

    private Long id;
    private String code;
    private Long usuarioId;
    private String usuarioCode;
    private Long contaId;
    private String contaCode;
    private Long categoriaId;
    private String categoriaCode;
    private BigDecimal valorPlanejado;
    private boolean recorrente;
    private short mesReferencia;
    private short anoReferencia;
    private boolean ativa;
    /**
     * Gasto fixo: no dia {@code diaDebito}, se o gasto do mês ainda não apareceu, a rotina da
     * meia-noite lança o valor planejado. Só vale para categoria de natureza FIXO.
     */
    private boolean debitoAutomatico;
    private Short diaDebito;
    /** Última competência ("2026-12") já tratada pela rotina, lançando ou não. Evita lançar duas vezes. */
    private String ultimaCompetenciaDebito;
    private OffsetDateTime criadoEm;
    private OffsetDateTime atualizadoEm;

    public CaixinhaOrcamento(Long id, String code, Long usuarioId, String usuarioCode,
                             Long contaId, String contaCode, Long categoriaId, String categoriaCode,
                             BigDecimal valorPlanejado, boolean recorrente,
                             short mesReferencia, short anoReferencia, boolean ativa,
                             OffsetDateTime criadoEm, OffsetDateTime atualizadoEm) {
        this.id = id;
        this.code = code;
        this.usuarioId = usuarioId;
        this.usuarioCode = usuarioCode;
        this.contaId = contaId;
        this.contaCode = contaCode;
        this.categoriaId = categoriaId;
        this.categoriaCode = categoriaCode;
        this.valorPlanejado = valorPlanejado;
        this.recorrente = recorrente;
        this.mesReferencia = mesReferencia;
        this.anoReferencia = anoReferencia;
        this.ativa = ativa;
        this.criadoEm = criadoEm;
        this.atualizadoEm = atualizadoEm;
    }

    /** Construtor de criação: gera o code, nasce ativa. */
    public CaixinhaOrcamento(Long usuarioId, String usuarioCode, Long contaId, String contaCode,
                             Long categoriaId, String categoriaCode, BigDecimal valorPlanejado,
                             boolean recorrente, short mesReferencia, short anoReferencia) {
        this(null, CodeGenerator.gerar(), usuarioId, usuarioCode, contaId, contaCode,
                categoriaId, categoriaCode, valorPlanejado, recorrente, mesReferencia, anoReferencia,
                true, OffsetDateTime.now(), null);
    }

    public void validar() {
        if (usuarioId == null || usuarioCode == null || usuarioCode.isBlank()) {
            throw new CaixinhaInvalidaException("Usuário é obrigatório");
        }
        if (contaId == null || contaCode == null || contaCode.isBlank()) {
            throw new CaixinhaInvalidaException("Conta é obrigatória");
        }
        if (categoriaId == null || categoriaCode == null || categoriaCode.isBlank()) {
            throw new CaixinhaInvalidaException("Categoria é obrigatória");
        }
        if (valorPlanejado == null || valorPlanejado.signum() <= 0) {
            throw new CaixinhaInvalidaException("Valor planejado deve ser maior que zero");
        }
        if (valorPlanejado.abs().compareTo(Transacao.VALOR_MAXIMO) > 0) {
            throw new CaixinhaInvalidaException("Valor planejado excede o máximo permitido");
        }
        if (mesReferencia < 1 || mesReferencia > 12) {
            throw new CaixinhaInvalidaException("Mês de referência deve estar entre 1 e 12");
        }
        if (anoReferencia < 2000 || anoReferencia > 2100) {
            throw new CaixinhaInvalidaException("Ano de referência inválido");
        }
        if (debitoAutomatico && (diaDebito == null || diaDebito < 1 || diaDebito > 28)) {
            throw new CaixinhaInvalidaException("Dia do débito automático deve estar entre 1 e 28");
        }
    }

    /** Liga ou desliga o débito automático. Desligado, o dia é descartado. */
    public void configurarDebito(boolean debitoAutomatico, Short diaDebito) {
        this.debitoAutomatico = debitoAutomatico;
        this.diaDebito = debitoAutomatico ? diaDebito : null;
    }

    /** {@code true} quando a rotina deve olhar esta caixinha no dia informado. */
    public boolean debitoPendenteEm(java.time.LocalDate hoje) {
        if (!debitoAutomatico || diaDebito == null) return false;
        YearMonth competencia = YearMonth.from(hoje);
        if (!valeNoMes(competencia)) return false;
        if (competencia.toString().equals(ultimaCompetenciaDebito)) return false;
        return hoje.getDayOfMonth() >= diaDebito;
    }

    public void marcarDebitoProcessado(YearMonth competencia) {
        this.ultimaCompetenciaDebito = competencia.toString();
        this.atualizadoEm = OffsetDateTime.now();
    }

    public YearMonth inicioVigencia() {
        return YearMonth.of(anoReferencia, mesReferencia);
    }

    /** {@code true} quando a caixinha está ativa e vale para o mês informado. */
    public boolean valeNoMes(YearMonth periodo) {
        if (!ativa) return false;
        YearMonth inicio = inicioVigencia();
        return recorrente ? !periodo.isBefore(inicio) : periodo.equals(inicio);
    }

    /** Mesma conta e mesma categoria: duas caixinhas assim disputam o mesmo orçamento. */
    public boolean mesmoOrcamentoQue(CaixinhaOrcamento outra) {
        return contaId.equals(outra.contaId) && categoriaId.equals(outra.categoriaId);
    }

    public void atualizar(Long contaId, String contaCode, Long categoriaId, String categoriaCode,
                          BigDecimal valorPlanejado, boolean recorrente,
                          short mesReferencia, short anoReferencia, boolean ativa) {
        this.contaId = contaId;
        this.contaCode = contaCode;
        this.categoriaId = categoriaId;
        this.categoriaCode = categoriaCode;
        this.valorPlanejado = valorPlanejado;
        this.recorrente = recorrente;
        this.mesReferencia = mesReferencia;
        this.anoReferencia = anoReferencia;
        this.ativa = ativa;
        this.atualizadoEm = OffsetDateTime.now();
    }

    /** Exclusão lógica: some do resumo, mas o histórico fica. */
    public void desativar() {
        this.ativa = false;
        this.atualizadoEm = OffsetDateTime.now();
    }
}
