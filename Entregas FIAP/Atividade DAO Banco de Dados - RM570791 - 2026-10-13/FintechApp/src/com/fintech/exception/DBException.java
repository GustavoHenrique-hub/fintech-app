package com.fintech.exception;

import java.sql.SQLException;

/**
 * Erro de acesso ao banco de dados, com uma mensagem amigavel
 * para os problemas mais comuns do Oracle.
 */
public class DBException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public DBException(String mensagem) {
        super(mensagem);
    }

    public DBException(String mensagem, Throwable causa) {
        super(mensagem, causa);
    }

    public static DBException traduzir(String operacao, SQLException e) {
        String motivo = switch (e.getErrorCode()) {
            case 942 -> "a tabela ou view nao existe (rode o script sql/01_ddl_oracle.sql)";
            case 1 -> "registro duplicado (violacao de chave unica)";
            case 2291 -> "registro pai nao encontrado (violacao de chave estrangeira)";
            case 2290 -> "valor fora do dominio permitido (violacao de CHECK)";
            case 1400 -> "campo obrigatorio nao informado";
            case 1017 -> "usuario ou senha do banco invalidos";
            case 12541, 12514, 12505, 17002 -> "banco de dados indisponivel ou fora do ar";
            default -> e.getMessage();
        };
        return new DBException("Erro ao " + operacao + ": " + motivo, e);
    }
}
