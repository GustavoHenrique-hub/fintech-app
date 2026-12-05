package com.fintech.model;

/** Tabela T_FIN_CONTAS_FINANCEIRAS. */
public class ContaFinanceira {

    private Long id;
    private String codigo;
    private Usuario titular;
    private Banco banco;
    private TipoConta tipo;
    private double saldoInicial;
    private double saldoAtual;
    private boolean padrao;
    private boolean ativa = true;

    public ContaFinanceira() {
    }

    public ContaFinanceira(String codigo, Usuario titular, Banco banco, TipoConta tipo,
                           double saldoInicial, boolean padrao) {
        setCodigo(codigo);
        setTitular(titular);
        setBanco(banco);
        setTipo(tipo);
        setSaldoInicial(saldoInicial);
        this.saldoAtual = saldoInicial;
        this.padrao = padrao;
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
            throw new IllegalArgumentException("Codigo da conta deve ter de 1 a 6 caracteres");
        }
        this.codigo = codigo;
    }

    public Usuario getTitular() {
        return titular;
    }

    public void setTitular(Usuario titular) {
        if (titular == null) {
            throw new IllegalArgumentException("Titular e obrigatorio");
        }
        this.titular = titular;
    }

    public Banco getBanco() {
        return banco;
    }

    public void setBanco(Banco banco) {
        if (banco == null) {
            throw new IllegalArgumentException("Banco e obrigatorio");
        }
        this.banco = banco;
    }

    public TipoConta getTipo() {
        return tipo;
    }

    public void setTipo(TipoConta tipo) {
        if (tipo == null) {
            throw new IllegalArgumentException("Tipo da conta e obrigatorio");
        }
        this.tipo = tipo;
    }

    public double getSaldoInicial() {
        return saldoInicial;
    }

    public void setSaldoInicial(double saldoInicial) {
        if (saldoInicial < 0) {
            throw new IllegalArgumentException("Saldo inicial nao pode ser negativo");
        }
        this.saldoInicial = saldoInicial;
    }

    public double getSaldoAtual() {
        return saldoAtual;
    }

    public void setSaldoAtual(double saldoAtual) {
        this.saldoAtual = saldoAtual;
    }

    public boolean isPadrao() {
        return padrao;
    }

    public void setPadrao(boolean padrao) {
        this.padrao = padrao;
    }

    public boolean isAtiva() {
        return ativa;
    }

    public void setAtiva(boolean ativa) {
        this.ativa = ativa;
    }

    @Override
    public String toString() {
        return String.format("ContaFinanceira{id=%d, codigo='%s', titular='%s', banco='%s', tipo=%s, saldoAtual=R$ %.2f, padrao=%s}",
                id, codigo, titular.getNome(), banco.getNome(), tipo, saldoAtual, padrao ? "S" : "N");
    }
}
