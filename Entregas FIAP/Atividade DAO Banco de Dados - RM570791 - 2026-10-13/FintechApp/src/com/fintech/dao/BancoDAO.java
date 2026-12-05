package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.Banco;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/** Somente leitura: os bancos sao dados de dominio carregados pelo script DDL. */
public class BancoDAO {

    static final String COLUNAS = "b.banco_id, b.banco_code, b.nome AS banco_nome";

    private static final String SQL_SELECT_ALL = "SELECT " + COLUNAS
            + " FROM t_fin_bancos b ORDER BY b.banco_id";

    public List<Banco> getAll() {
        List<Banco> bancos = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                bancos.add(mapear(rs));
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar os bancos", e);
        }
        return bancos;
    }

    static Banco mapear(ResultSet rs) throws SQLException {
        return new Banco(rs.getLong("banco_id"), rs.getString("banco_code"), rs.getString("banco_nome"));
    }
}
