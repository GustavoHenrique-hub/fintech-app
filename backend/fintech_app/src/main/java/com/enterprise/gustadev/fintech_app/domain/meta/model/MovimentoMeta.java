package com.enterprise.gustadev.fintech_app.domain.meta.model;

import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.YearMonth;

/**
 * Ledger da meta: cada entrada ou saída de dinheiro, com a conta envolvida e a transação gerada.
 * Nada é apagado: a revogação é um movimento novo que aponta para o depósito revogado.
 */
@Getter
@Setter
public class MovimentoMeta {

    private Long id;
    private String code;
    private Long metaId;
    private String metaCode;
    private Long usuarioId;
    /** Conta de onde o dinheiro saiu (entrada) ou para onde voltou (saída). */
    private Long contaId;
    private String contaCode;
    private TipoMovimentoMeta tipo;
    /** Sempre positivo; a direção vem do tipo. */
    private BigDecimal valor;
    /** Mês a que o movimento se refere ("2026-12"). No depósito mensal, é o mês do check. */
    private String competencia;
    /** {@code true} quando feito pela rotina da meia-noite. */
    private boolean automatico;
    private String justificativa;
    /** Na REVOGACAO: o DEPOSITO_MENSAL revogado. */
    private Long movimentoRevogadoId;
    /** No DEPOSITO_MENSAL: quando foi revogado ({@code null} enquanto vale). */
    private OffsetDateTime revogadoEm;
    private Long transacaoId;
    private String transacaoCode;
    private OffsetDateTime criadoEm;

    public MovimentoMeta(Long id, String code, Long metaId, String metaCode, Long usuarioId,
                         Long contaId, String contaCode, TipoMovimentoMeta tipo, BigDecimal valor,
                         String competencia, boolean automatico, String justificativa,
                         Long movimentoRevogadoId, OffsetDateTime revogadoEm,
                         Long transacaoId, String transacaoCode, OffsetDateTime criadoEm) {
        this.id = id;
        this.code = code;
        this.metaId = metaId;
        this.metaCode = metaCode;
        this.usuarioId = usuarioId;
        this.contaId = contaId;
        this.contaCode = contaCode;
        this.tipo = tipo;
        this.valor = valor;
        this.competencia = competencia;
        this.automatico = automatico;
        this.justificativa = justificativa;
        this.movimentoRevogadoId = movimentoRevogadoId;
        this.revogadoEm = revogadoEm;
        this.transacaoId = transacaoId;
        this.transacaoCode = transacaoCode;
        this.criadoEm = criadoEm;
    }

    public static MovimentoMeta novo(Meta meta, Long contaId, String contaCode, TipoMovimentoMeta tipo,
                                     BigDecimal valor, YearMonth competencia, boolean automatico,
                                     String justificativa) {
        return new MovimentoMeta(null, CodeGenerator.gerar(), meta.getId(), meta.getCode(), meta.getUsuarioId(),
                contaId, contaCode, tipo, valor, competencia.toString(), automatico, justificativa,
                null, null, null, null, OffsetDateTime.now(Meta.FUSO));
    }

    public YearMonth competenciaComoMes() {
        return YearMonth.parse(competencia);
    }

    /** Depósito mensal que ainda vale (não foi revogado). */
    public boolean isDepositoMensalValido() {
        return tipo == TipoMovimentoMeta.DEPOSITO_MENSAL && revogadoEm == null;
    }

    public void revogar() {
        this.revogadoEm = OffsetDateTime.now(Meta.FUSO);
    }
}
