package com.fintech.model;

import java.time.LocalDate;

/** Tabela T_FIN_USUARIOS. */
public class Usuario {

    private Long id;
    private String codigo;
    private String cpf;
    private String nome;
    private String email;
    private String senha;
    private String telefone;
    private LocalDate dataNascimento;
    private boolean emailVerificado;

    public Usuario() {
    }

    public Usuario(String codigo, String cpf, String nome, String email, String senha,
                   String telefone, LocalDate dataNascimento) {
        setCodigo(codigo);
        setCpf(cpf);
        setNome(nome);
        setEmail(email);
        setSenha(senha);
        setTelefone(telefone);
        setDataNascimento(dataNascimento);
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
            throw new IllegalArgumentException("Codigo do usuario deve ter de 1 a 6 caracteres");
        }
        this.codigo = codigo;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        if (cpf == null || cpf.isBlank()) {
            throw new IllegalArgumentException("CPF e obrigatorio");
        }
        this.cpf = cpf;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("Nome e obrigatorio");
        }
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        if (email == null || !email.contains("@")) {
            throw new IllegalArgumentException("E-mail invalido");
        }
        this.email = email;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        if (senha == null || senha.length() < 6) {
            throw new IllegalArgumentException("Senha deve ter ao menos 6 caracteres");
        }
        this.senha = senha;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public void setDataNascimento(LocalDate dataNascimento) {
        if (dataNascimento == null || dataNascimento.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Data de nascimento invalida");
        }
        this.dataNascimento = dataNascimento;
    }

    public boolean isEmailVerificado() {
        return emailVerificado;
    }

    public void setEmailVerificado(boolean emailVerificado) {
        this.emailVerificado = emailVerificado;
    }

    @Override
    public String toString() {
        return String.format("Usuario{id=%d, codigo='%s', nome='%s', cpf='%s', email='%s', telefone='%s', nascimento=%s}",
                id, codigo, nome, cpf, email, telefone, dataNascimento);
    }
}
