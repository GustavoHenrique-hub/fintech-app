package com.fintech.dao;

import com.fintech.exception.DBException;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Fabrica de conexoes com o Oracle da FIAP.
 * Le url/usuario/senha do arquivo db.properties (raiz do projeto);
 * as variaveis de ambiente FIAP_DB_USER e FIAP_DB_PASSWORD, se existirem, tem prioridade.
 */
public final class ConnectionManager {

    private static final String ARQUIVO_CONFIG = "db.properties";

    private static String url;
    private static String usuario;
    private static String senha;

    private ConnectionManager() {
    }

    public static Connection getConnection() {
        carregarConfiguracao();
        try {
            return DriverManager.getConnection(url, usuario, senha);
        } catch (SQLException e) {
            throw DBException.traduzir("conectar ao banco de dados", e);
        }
    }

    private static synchronized void carregarConfiguracao() {
        if (url != null) {
            return;
        }
        Properties props = new Properties();
        try (InputStream in = new FileInputStream(ARQUIVO_CONFIG)) {
            props.load(in);
        } catch (IOException e) {
            throw new DBException("Nao foi possivel ler o arquivo " + ARQUIVO_CONFIG
                    + " (execute o programa a partir da raiz do projeto)", e);
        }
        url = props.getProperty("db.url");
        usuario = valorOuPadrao(System.getenv("FIAP_DB_USER"), props.getProperty("db.user"));
        senha = valorOuPadrao(System.getenv("FIAP_DB_PASSWORD"), props.getProperty("db.password"));
    }

    private static String valorOuPadrao(String valor, String padrao) {
        return valor == null || valor.isBlank() ? padrao : valor;
    }
}
