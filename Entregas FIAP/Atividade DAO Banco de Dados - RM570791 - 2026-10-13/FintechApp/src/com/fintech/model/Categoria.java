package com.fintech.model;

/** Tabela T_FIN_CATEGORIAS (dominio carregado pelo script DDL). */
public class Categoria {

    private final Long id;
    private final String codigo;
    private final String nome;
    private final TipoCategoria tipo;

    public Categoria(Long id, String codigo, String nome, TipoCategoria tipo) {
        this.id = id;
        this.codigo = codigo;
        this.nome = nome;
        this.tipo = tipo;
    }

    public Long getId() {
        return id;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getNome() {
        return nome;
    }

    public TipoCategoria getTipo() {
        return tipo;
    }

    @Override
    public String toString() {
        return String.format("Categoria{id=%d, codigo='%s', nome='%s', tipo=%s}", id, codigo, nome, tipo);
    }
}
