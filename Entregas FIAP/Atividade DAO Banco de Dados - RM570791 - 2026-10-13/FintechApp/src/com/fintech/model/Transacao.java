package com.fintech.model;

import java.time.LocalDate;

/**
 * Tabela T_FIN_TRANSACOES: receitas e despesas.
 * A direcao vem do tipo da categoria (RECEITA / GASTO).
 */
public class Transacao {

    private Long id;
    private String codigo;
    private ContaFinanceira conta;
    private Categoria categoria;
    private String descricao;
    private double valor;
    private LocalDate dataTransacao;
    private String estabelecimento;
    private boolean recorrente;

    public Transacao() {
    }

    public Transacao(String codigo, ContaFinanceira conta, Categoria categoria, String descricao,
                     double valor, LocalDate dataTransacao, String estabelecimento, boolean recorrente) {
        setCodigo(codigo);
        setConta(conta);
        setCategoria(categoria);
        setDescricao(descricao);
        setValor(valor);
        setDataTransacao(dataTransacao);
        setEstabelecimento(estabelecimento);
        setRecorrente(recorrente);
    }

    public boolean isReceita() {
        return categoria.getTipo() == TipoCategoria.RECEITA
                || (categoria.getTipo() == TipoCategoria.AMBOS && valor > 0);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        if (codigo == null || codigo.isBlank() || codigo.length() > 6) {
            throw new IllegalArgumentException("Codigo da transacao deve ter de 1 a 6 caracteres");
        }
        this.codigo = codigo;
    }

    public ContaFinanceira getConta() {
        return conta;
    }

    public void setConta(ContaFinanceira conta) {
        if (conta == null) {
            throw new IllegalArgumentException("Conta e obrigatoria");
        }
        this.conta = conta;
    }

    public Categoria getCategoria() {
        return categoria;
    }

    public void setCategoria(Categoria categoria) {
        if (categoria == null) {
            throw new IllegalArgumentException("Categoria e obrigatoria");
        }
        this.categoria = categoria;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public double getValor() {
        return valor;
    }

    public void setValor(double valor) {
        if (valor == 0) {
            throw new IllegalArgumentException("Valor da transacao nao pode ser zero");
        }
        this.valor = valor;
    }

    public LocalDate getDataTransacao() {
        return dataTransacao;
    }

    public void setDataTransacao(LocalDate dataTransacao) {
        if (dataTransacao == null) {
            throw new IllegalArgumentException("Data da transacao e obrigatoria");
        }
        this.dataTransacao = dataTransacao;
    }

    public String getEstabelecimento() {
        return estabelecimento;
    }

    public void setEstabelecimento(String estabelecimento) {
        this.estabelecimento = estabelecimento;
    }

    public boolean isRecorrente() {
        return recorrente;
    }

    public void setRecorrente(boolean recorrente) {
        this.recorrente = recorrente;
    }

    @Override
    public String toString() {
        return String.format("Transacao{id=%d, codigo='%s', %s, conta='%s', categoria='%s', descricao='%s', valor=R$ %.2f, data=%s, estabelecimento='%s'}",
                id, codigo, isReceita() ? "RECEITA" : "DESPESA", conta.getCodigo(), categoria.getNome(),
                descricao, valor, dataTransacao, estabelecimento);
    }
}
