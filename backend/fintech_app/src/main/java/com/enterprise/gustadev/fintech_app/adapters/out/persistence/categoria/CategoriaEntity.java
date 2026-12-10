package com.enterprise.gustadev.fintech_app.adapters.out.persistence.categoria;

import com.enterprise.gustadev.fintech_app.domain.categoria.model.Categoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "categorias")
@Getter
@Setter
@NoArgsConstructor
public class CategoriaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "categoria_id")
    private Long id;

    @Column(name = "categoria_code", unique = true, nullable = false, length = 6)
    private String code;

    @Column(nullable = false, length = 100)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TipoCategoria tipo;

    @Column(length = 50)
    private String icone;

    @Column(name = "cor_hex", length = 7)
    private String corHex;

    @Column
    private Boolean padrao = false;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private NaturezaCategoria natureza;

    @Column(columnDefinition = "BOOLEAN DEFAULT FALSE")
    private Boolean sistema = false;

    @Column(name = "criado_em", nullable = false)
    private OffsetDateTime criadoEm;

    public static CategoriaEntity fromDomain(Categoria domain) {
        CategoriaEntity entity = new CategoriaEntity();
        entity.id = domain.getId();
        entity.code = domain.getCode();
        entity.nome = domain.getNome();
        entity.tipo = domain.getTipo();
        entity.icone = domain.getIcone();
        entity.corHex = domain.getCorHex();
        entity.padrao = domain.isPadrao();
        entity.natureza = domain.getNatureza();
        entity.sistema = domain.isSistema();
        entity.criadoEm = domain.getCriadoEm();
        return entity;
    }

    public Categoria toDomain() {
        Categoria c = new Categoria(id, nome, tipo, icone, corHex,
                padrao != null && padrao, criadoEm);
        c.setCode(code);
        c.setNatureza(natureza);
        c.setSistema(sistema != null && sistema);
        return c;
    }
}
