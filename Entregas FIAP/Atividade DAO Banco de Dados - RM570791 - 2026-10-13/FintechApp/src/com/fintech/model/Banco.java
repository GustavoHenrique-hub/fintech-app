package com.fintech.model;

/** Tabela T_FIN_BANCOS (dominio carregado pelo script DDL). */
public class Banco {

    private final Long id;
    private final String codigo;
    private final String nome;

    public Banco(Long id, String codigo, String nome) {
        this.id = id;
        this.codigo = codigo;
        this.nome = nome;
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

    @Override
    public String toString() {
        return String.format("Banco{id=%d, codigo='%s', nome='%s'}", id, codigo, nome);
    }
}
