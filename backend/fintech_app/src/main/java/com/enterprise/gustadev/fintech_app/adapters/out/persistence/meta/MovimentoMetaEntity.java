package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.MovimentoMeta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.TipoMovimentoMeta;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "movimentos_meta", indexes = @Index(name = "idx_movimentos_meta_meta", columnList = "meta_id, competencia"))
@Getter
@Setter
@NoArgsConstructor
public class MovimentoMetaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "movimento_id")
    private Long id;

    @Column(name = "movimento_code", unique = true, nullable = false, length = 6)
    private String code;

    @Column(name = "meta_id", nullable = false)
    private Long metaId;

    @Column(name = "meta_code", nullable = false, length = 6)
    private String metaCode;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(name = "conta_id", nullable = false)
    private Long contaId;

    @Column(name = "conta_code", nullable = false, length = 6)
    private String contaCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoMovimentoMeta tipo;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false, length = 7)
    private String competencia;

    @Column(nullable = false)
    private boolean automatico;

    @Column(length = 280)
    private String justificativa;

    @Column(name = "movimento_revogado_id")
    private Long movimentoRevogadoId;

    @Column(name = "revogado_em")
    private OffsetDateTime revogadoEm;

    @Column(name = "transacao_id")
    private Long transacaoId;

    @Column(name = "transacao_code", length = 6)
    private String transacaoCode;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    public static MovimentoMetaEntity fromDomain(MovimentoMeta d) {
        MovimentoMetaEntity e = new MovimentoMetaEntity();
        e.id = d.getId();
        e.code = d.getCode();
        e.metaId = d.getMetaId();
        e.metaCode = d.getMetaCode();
        e.usuarioId = d.getUsuarioId();
        e.contaId = d.getContaId();
        e.contaCode = d.getContaCode();
        e.tipo = d.getTipo();
        e.valor = d.getValor();
        e.competencia = d.getCompetencia();
        e.automatico = d.isAutomatico();
        e.justificativa = d.getJustificativa();
        e.movimentoRevogadoId = d.getMovimentoRevogadoId();
        e.revogadoEm = d.getRevogadoEm();
        e.transacaoId = d.getTransacaoId();
        e.transacaoCode = d.getTransacaoCode();
        e.criadoEm = d.getCriadoEm();
        return e;
    }

    public MovimentoMeta toDomain() {
        return new MovimentoMeta(id, code, metaId, metaCode, usuarioId, contaId, contaCode, tipo, valor,
                competencia, automatico, justificativa, movimentoRevogadoId, revogadoEm,
                transacaoId, transacaoCode, criadoEm);
    }
}
