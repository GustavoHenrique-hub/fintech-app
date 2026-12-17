package com.enterprise.gustadev.fintech_app.domain.categoria.model;

import com.enterprise.gustadev.fintech_app.domain.categoria.exception.CategoriaInvalidaException;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.NaturezaCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.TipoCategoria;
import com.enterprise.gustadev.fintech_app.domain.shared.util.CodeGenerator;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;

@Getter
@Setter
public class Categoria {

    private Long id;
    private String code;
    private String nome;
    private TipoCategoria tipo;
    private String icone;
    private String corHex;
    private boolean padrao;
    /** Só para despesa (GASTO/AMBOS); {@code null} em receita. Despesa sem valor conta como VARIAVEL. */
    private NaturezaCategoria natureza;
    /** Categoria interna do sistema (ex.: "Metas"): não aparece para o usuário escolher. */
    private boolean sistema;
    private OffsetDateTime criadoEm;

    public Categoria(Long id, String nome, TipoCategoria tipo, String icone,
                     String corHex, boolean padrao, OffsetDateTime criadoEm) {
        this.id = id;
        this.nome = nome;
        this.tipo = tipo;
        this.icone = icone;
        this.corHex = corHex;
        this.padrao = padrao;
        this.criadoEm = criadoEm;
    }

    public Categoria(String nome, TipoCategoria tipo, String icone, String corHex) {
        this(null, nome, tipo, icone, corHex, false, OffsetDateTime.now());
        this.code = CodeGenerator.gerar();
    }

    public void validar() {
        if (nome == null || nome.isBlank()) {
            throw new CategoriaInvalidaException("Nome é obrigatório");
        }
        if (tipo == null) {
            throw new CategoriaInvalidaException("Tipo é obrigatório");
        }
        if (tipo == TipoCategoria.RECEITA) {
            natureza = null;
        } else if (natureza == null) {
            natureza = NaturezaCategoria.VARIAVEL;
        }
    }

    /** Natureza efetiva: despesa sem valor gravado (linhas antigas) conta como VARIAVEL. */
    public NaturezaCategoria naturezaEfetiva() {
        if (tipo == TipoCategoria.RECEITA) return null;
        return natureza != null ? natureza : NaturezaCategoria.VARIAVEL;
    }

    public boolean isFixa() {
        return naturezaEfetiva() == NaturezaCategoria.FIXO;
    }
}
