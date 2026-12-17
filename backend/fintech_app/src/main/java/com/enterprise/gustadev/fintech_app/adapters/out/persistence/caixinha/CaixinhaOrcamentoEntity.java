package com.enterprise.gustadev.fintech_app.adapters.out.persistence.caixinha;

import com.enterprise.gustadev.fintech_app.adapters.out.persistence.categoria.CategoriaEntity;
import com.enterprise.gustadev.fintech_app.adapters.out.persistence.contafinanceira.ContaFinanceiraEntity;
import com.enterprise.gustadev.fintech_app.domain.caixinha.model.CaixinhaOrcamento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinColumns;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "caixinhas_orcamento")
@Getter
@Setter
@NoArgsConstructor
public class CaixinhaOrcamentoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "caixinha_id")
    private Long id;

    @Column(name = "caixinha_code", unique = true, nullable = false, length = 6)
    private String code;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(name = "usuario_code", nullable = false, length = 6)
    private String usuarioCode;

    @Column(name = "conta_id", nullable = false)
    private Long contaId;

    @Column(name = "conta_code", nullable = false, length = 6)
    private String contaCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumns(
            value = {
                    @JoinColumn(name = "conta_id", referencedColumnName = "conta_id",
                            insertable = false, updatable = false),
                    @JoinColumn(name = "conta_code", referencedColumnName = "conta_code",
                            insertable = false, updatable = false)
            },
            foreignKey = @ForeignKey(name = "fk_caixinhas_orcamento_conta")
    )
    private ContaFinanceiraEntity conta;

    @Column(name = "categoria_id", nullable = false)
    private Long categoriaId;

    @Column(name = "categoria_code", nullable = false, length = 6)
    private String categoriaCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumns(
            value = {
                    @JoinColumn(name = "categoria_id", referencedColumnName = "categoria_id",
                            insertable = false, updatable = false),
                    @JoinColumn(name = "categoria_code", referencedColumnName = "categoria_code",
                            insertable = false, updatable = false)
            },
            foreignKey = @ForeignKey(name = "fk_caixinhas_orcamento_categoria")
    )
    private CategoriaEntity categoria;

    @Column(name = "valor_planejado", nullable = false, precision = 15, scale = 2)
    private BigDecimal valorPlanejado;

    @Column(nullable = false)
    private boolean recorrente = true;

    @Column(name = "mes_referencia", nullable = false)
    private short mesReferencia;

    @Column(name = "ano_referencia", nullable = false)
    private short anoReferencia;

    @Column(nullable = false)
    private boolean ativa = true;

    @Column(name = "debito_automatico", columnDefinition = "BOOLEAN DEFAULT FALSE")
    private Boolean debitoAutomatico = false;

    @Column(name = "dia_debito")
    private Short diaDebito;

    @Column(name = "ultima_competencia_debito", length = 7)
    private String ultimaCompetenciaDebito;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    @Column(name = "atualizado_em")
    private OffsetDateTime atualizadoEm;

    public static CaixinhaOrcamentoEntity fromDomain(CaixinhaOrcamento d) {
        CaixinhaOrcamentoEntity e = new CaixinhaOrcamentoEntity();
        e.id = d.getId();
        e.code = d.getCode();
        e.usuarioId = d.getUsuarioId();
        e.usuarioCode = d.getUsuarioCode();
        e.contaId = d.getContaId();
        e.contaCode = d.getContaCode();
        e.categoriaId = d.getCategoriaId();
        e.categoriaCode = d.getCategoriaCode();
        e.valorPlanejado = d.getValorPlanejado();
        e.recorrente = d.isRecorrente();
        e.mesReferencia = d.getMesReferencia();
        e.anoReferencia = d.getAnoReferencia();
        e.ativa = d.isAtiva();
        e.debitoAutomatico = d.isDebitoAutomatico();
        e.diaDebito = d.getDiaDebito();
        e.ultimaCompetenciaDebito = d.getUltimaCompetenciaDebito();
        e.criadoEm = d.getCriadoEm();
        e.atualizadoEm = d.getAtualizadoEm();
        return e;
    }

    public CaixinhaOrcamento toDomain() {
        CaixinhaOrcamento c = new CaixinhaOrcamento(id, code, usuarioId, usuarioCode, contaId, contaCode,
                categoriaId, categoriaCode, valorPlanejado, recorrente, mesReferencia, anoReferencia,
                ativa, criadoEm, atualizadoEm);
        c.setDebitoAutomatico(debitoAutomatico != null && debitoAutomatico);
        c.setDiaDebito(diaDebito);
        c.setUltimaCompetenciaDebito(ultimaCompetenciaDebito);
        return c;
    }
}
