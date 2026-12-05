package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.Categoria;
import com.fintech.model.TipoCategoria;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/** Somente leitura: as categorias padrao sao carregadas pelo script DDL. */
public class CategoriaDAO {

    static final String COLUNAS = "cat.categoria_id, cat.categoria_code, cat.nome AS categoria_nome, "
            + "cat.tipo AS categoria_tipo";

    private static final String SQL_SELECT_ALL = "SELECT " + COLUNAS
            + " FROM t_fin_categorias cat ORDER BY cat.categoria_id";

    public List<Categoria> getAll() {
        List<Categoria> categorias = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                categorias.add(mapear(rs));
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar as categorias", e);
        }
        return categorias;
    }

    static Categoria mapear(ResultSet rs) throws SQLException {
        return new Categoria(rs.getLong("categoria_id"), rs.getString("categoria_code"),
                rs.getString("categoria_nome"), TipoCategoria.valueOf(rs.getString("categoria_tipo")));
    }
}
