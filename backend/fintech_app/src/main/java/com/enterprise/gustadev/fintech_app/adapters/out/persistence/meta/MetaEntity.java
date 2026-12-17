package com.enterprise.gustadev.fintech_app.adapters.out.persistence.meta;

import com.enterprise.gustadev.fintech_app.domain.meta.model.Meta;
import com.enterprise.gustadev.fintech_app.domain.meta.model.StatusMeta;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Entity
@Table(name = "metas", indexes = @Index(name = "idx_metas_usuario", columnList = "usuario_id, status"))
@Getter
@Setter
@NoArgsConstructor
public class MetaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "meta_id")
    private Long id;

    @Column(name = "meta_code", unique = true, nullable = false, length = 6)
    private String code;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(name = "usuario_code", nullable = false, length = 6)
    private String usuarioCode;

    @Column(name = "conta_id", nullable = false)
    private Long contaId;

    @Column(name = "conta_code", nullable = false, length = 6)
    private String contaCode;

    @Column(nullable = false, length = 60)
    private String nome;

    @Column(length = 50)
    private String icone;

    @Column(name = "cor_hex", length = 7)
    private String corHex;

    @Column(name = "valor_alvo", nullable = false, precision = 15, scale = 2)
    private BigDecimal valorAlvo;

    @Column(name = "valor_mensal", nullable = false, precision = 15, scale = 2)
    private BigDecimal valorMensal;

    @Column(name = "dia_deposito", nullable = false)
    private short diaDeposito;

    @Column(name = "data_limite")
    private LocalDate dataLimite;

    @Column(name = "valor_guardado", nullable = false, precision = 15, scale = 2)
    private BigDecimal valorGuardado;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private StatusMeta status;

    @Column(name = "mes_inicio", nullable = false)
    private short mesInicio;

    @Column(name = "ano_inicio", nullable = false)
    private short anoInicio;

    @Column(name = "ultimo_aviso_sem_saldo")
    private LocalDate ultimoAvisoSemSaldo;

    @Column(name = "ultima_competencia_fechada", length = 7)
    private String ultimaCompetenciaFechada;

    @Version
    @Column(nullable = false)
    private int versao;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    @Column(name = "atualizado_em")
    private OffsetDateTime atualizadoEm;

    public static MetaEntity fromDomain(Meta d) {
        MetaEntity e = new MetaEntity();
        e.id = d.getId();
        e.code = d.getCode();
        e.usuarioId = d.getUsuarioId();
        e.usuarioCode = d.getUsuarioCode();
        e.contaId = d.getContaId();
        e.contaCode = d.getContaCode();
        e.nome = d.getNome();
        e.icone = d.getIcone();
        e.corHex = d.getCorHex();
        e.valorAlvo = d.getValorAlvo();
        e.valorMensal = d.getValorMensal();
        e.diaDeposito = d.getDiaDeposito();
        e.dataLimite = d.getDataLimite();
        e.valorGuardado = d.getValorGuardado();
        e.status = d.getStatus();
        e.mesInicio = d.getMesInicio();
        e.anoInicio = d.getAnoInicio();
        e.ultimoAvisoSemSaldo = d.getUltimoAvisoSemSaldo();
        e.ultimaCompetenciaFechada = d.getUltimaCompetenciaFechada();
        e.versao = d.getVersao();
        e.criadoEm = d.getCriadoEm();
        e.atualizadoEm = d.getAtualizadoEm();
        return e;
    }

    public Meta toDomain() {
        Meta m = new Meta(id, code, usuarioId, usuarioCode, contaId, contaCode, nome, icone, corHex,
                valorAlvo, valorMensal, diaDeposito, dataLimite, valorGuardado, status,
                mesInicio, anoInicio, versao, criadoEm, atualizadoEm);
        m.setUltimoAvisoSemSaldo(ultimoAvisoSemSaldo);
        m.setUltimaCompetenciaFechada(ultimaCompetenciaFechada);
        return m;
    }
}
