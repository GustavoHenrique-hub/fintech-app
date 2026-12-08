package com.enterprise.gustadev.fintech_app.domain.usuario.model;

import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;
import jakarta.persistence.Column;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Setter
@Getter
public class Usuario {

    private Long idUsuario;
    private String usuarioCode;
    private String cpf;
    private String nome;
    private String email;
    private String senha;
    private String telefone;
    private Long telegramChatID;
    private Long whatsappChatID;
    private Boolean emailVerificado;
    private LocalDate dtNascimento;
    private LocalDateTime excluidoEm;

    public Usuario(Long idUsuario, String usuarioCode, String cpf, String nome, String email, String senha, String telefone, Long telegramChatID, Long whatsappChatID, Boolean emailVerificado, LocalDate dtNascimento, LocalDateTime excluidoEm) {
        this.idUsuario = idUsuario;
        this.usuarioCode = usuarioCode;
        // CPF é opcional: o app ainda não usa (sem open finance). Vazio vira null
        // para não colidir com a restrição UNIQUE da coluna.
        this.cpf = (cpf == null || cpf.isBlank()) ? null : cpf;
        this.nome = nome;
        this.email = email;
        this.senha = senha;
        this.telefone = telefone;
        this.telegramChatID = telegramChatID;
        this.whatsappChatID = whatsappChatID;
        this.emailVerificado = emailVerificado;
        this.dtNascimento = dtNascimento;
        this.excluidoEm = excluidoEm;
    }

    public Usuario(Long idUsuario, String usuarioCode, String cpf, String nome, String email, String senha, String telefone, Long telegramChatID, Long whatsappChatID, Boolean emailVerificado, LocalDate dtNascimento) {
        this(idUsuario, usuarioCode, cpf, nome, email, senha, telefone, telegramChatID, whatsappChatID, emailVerificado, dtNascimento, null);
    }

    public Usuario(String cpf, String nome, String email, String senha, String telefone, Long telegramChatID, Long whatsappChatID, Boolean emailVerificado, LocalDate dtNascimento) {
        this(null, null, cpf, nome, email, senha, telefone, telegramChatID, whatsappChatID, emailVerificado, dtNascimento);
    }

    /** Referência por identidade (id + code), usada quando só a chave do usuário é conhecida. */
    public Usuario(Long idUsuario, String usuarioCode) {
        this.idUsuario = idUsuario;
        this.usuarioCode = usuarioCode;
    }

    public void validar() {
        if (nome == null || nome.isBlank()) {
            throw new UsuarioInvalidoException("Nome e obrigatorio");
        }
        if (email == null || email.isBlank() || !email.contains("@")) {
            throw new UsuarioInvalidoException("Email invalido");
        }
        if (senha == null || senha.isBlank()) {
            throw new UsuarioInvalidoException("Senha e obrigatoria");
        }
        if (dtNascimento == null) {
            throw new UsuarioInvalidoException("Data de nascimento e obrigatoria");
        }
    }

    public boolean estaExcluido() {
        return excluidoEm != null;
    }

    public void anonimizar(String senhaInutilizavel, LocalDateTime momento) {
        this.nome = "USUARIO EXCLUIDO";
        this.email = "deleted_" + idUsuario + "_" + UUID.randomUUID().toString().substring(0, 8) + "@deleted.finsight.local";
        this.cpf = "DEL" + String.format("%08d", idUsuario);
        this.senha = senhaInutilizavel;
        this.telefone = null;
        this.telegramChatID = null;
        this.whatsappChatID = null;
        this.emailVerificado = false;
        this.excluidoEm = momento;
    }

}
