package com.fintech.model;

import java.time.LocalDate;

/** Tabela T_FIN_INVESTIMENTOS. */
public class Investimento {

    private Long id;
    private String codigo;
    private Usuario usuario;
    private ContaFinanceira conta;
    private String nome;
    private TipoInvestimento tipo;
    private double valorAplicado;
    private Double rentabilidadeAoAno;
    private LocalDate dataAplicacao;
    private LocalDate dataVencimento;
    private String status = "ATIVO";

    public Investimento() {
    }

    public Investimento(String codigo, Usuario usuario, ContaFinanceira conta, String nome, TipoInvestimento tipo,
                        double valorAplicado, Double rentabilidadeAoAno, LocalDate dataAplicacao,
                        LocalDate dataVencimento) {
        setCodigo(codigo);
        setUsuario(usuario);
        setConta(conta);
        setNome(nome);
        setTipo(tipo);
        setValorAplicado(valorAplicado);
        setRentabilidadeAoAno(rentabilidadeAoAno);
        setDataAplicacao(dataAplicacao);
        setDataVencimento(dataVencimento);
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
            throw new IllegalArgumentException("Codigo do investimento deve ter de 1 a 6 caracteres");
        }
        this.codigo = codigo;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        if (usuario == null) {
            throw new IllegalArgumentException("Usuario e obrigatorio");
        }
        this.usuario = usuario;
    }

    public ContaFinanceira getConta() {
        return conta;
    }

    public void setConta(ContaFinanceira conta) {
        if (conta == null) {
            throw new IllegalArgumentException("Conta de origem e obrigatoria");
        }
        this.conta = conta;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("Nome do investimento e obrigatorio");
        }
        this.nome = nome;
    }

    public TipoInvestimento getTipo() {
        return tipo;
    }

    public void setTipo(TipoInvestimento tipo) {
        if (tipo == null) {
            throw new IllegalArgumentException("Tipo do investimento e obrigatorio");
        }
        this.tipo = tipo;
    }

    public double getValorAplicado() {
        return valorAplicado;
    }

    public void setValorAplicado(double valorAplicado) {
        if (valorAplicado <= 0) {
            throw new IllegalArgumentException("Valor aplicado deve ser positivo");
        }
        this.valorAplicado = valorAplicado;
    }

    public Double getRentabilidadeAoAno() {
        return rentabilidadeAoAno;
    }

    public void setRentabilidadeAoAno(Double rentabilidadeAoAno) {
        this.rentabilidadeAoAno = rentabilidadeAoAno;
    }

    public LocalDate getDataAplicacao() {
        return dataAplicacao;
    }

    public void setDataAplicacao(LocalDate dataAplicacao) {
        if (dataAplicacao == null) {
            throw new IllegalArgumentException("Data de aplicacao e obrigatoria");
        }
        this.dataAplicacao = dataAplicacao;
    }

    public LocalDate getDataVencimento() {
        return dataVencimento;
    }

    public void setDataVencimento(LocalDate dataVencimento) {
        if (dataVencimento != null && dataAplicacao != null && dataVencimento.isBefore(dataAplicacao)) {
            throw new IllegalArgumentException("Vencimento nao pode ser anterior a aplicacao");
        }
        this.dataVencimento = dataVencimento;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    @Override
    public String toString() {
        String rentabilidade = rentabilidadeAoAno == null ? "-" : String.format("%.2f%%", rentabilidadeAoAno);
        return String.format("Investimento{id=%d, codigo='%s', usuario='%s', conta='%s', nome='%s', tipo=%s, valor=R$ %.2f, rentabilidade=%s a.a., aplicacao=%s, vencimento=%s, status=%s}",
                id, codigo, usuario.getNome(), conta.getCodigo(), nome, tipo, valorAplicado, rentabilidade,
                dataAplicacao, dataVencimento == null ? "-" : dataVencimento, status);
    }
}
