package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.Usuario;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class UsuarioDAO {

    /** Colunas do usuario (alias "u"), reaproveitadas nos JOINs das outras DAOs. */
    static final String COLUNAS = "u.usuario_id, u.usuario_code, u.cpf, u.nome AS usuario_nome, u.email, "
            + "u.senha, u.telefone, u.email_verificado, u.dt_nascimento";

    private static final String SQL_INSERT = "INSERT INTO t_fin_usuarios "
            + "(usuario_code, cpf, nome, email, senha, telefone, email_verificado, dt_nascimento) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

    private static final String SQL_SELECT_ALL = "SELECT " + COLUNAS
            + " FROM t_fin_usuarios u ORDER BY u.usuario_id";

    private static final String SQL_SELECT_BY_ID = "SELECT " + COLUNAS
            + " FROM t_fin_usuarios u WHERE u.usuario_id = ?";

    public void insert(Usuario usuario) {
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_INSERT, new String[]{"USUARIO_ID"})) {

            stmt.setString(1, usuario.getCodigo());
            stmt.setString(2, usuario.getCpf());
            stmt.setString(3, usuario.getNome());
            stmt.setString(4, usuario.getEmail());
            stmt.setString(5, usuario.getSenha());
            stmt.setString(6, usuario.getTelefone());
            stmt.setString(7, usuario.isEmailVerificado() ? "S" : "N");
            stmt.setDate(8, Date.valueOf(usuario.getDataNascimento()));
            stmt.executeUpdate();

            try (ResultSet chaves = stmt.getGeneratedKeys()) {
                if (chaves.next()) {
                    usuario.setId(chaves.getLong(1));
                }
            }
        } catch (SQLException e) {
            throw DBException.traduzir("cadastrar o usuario " + usuario.getNome(), e);
        }
    }

    public List<Usuario> getAll() {
        List<Usuario> usuarios = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                usuarios.add(mapear(rs));
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar os usuarios", e);
        }
        return usuarios;
    }

    public Usuario buscarPorId(long id) {
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_BY_ID)) {

            stmt.setLong(1, id);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? mapear(rs) : null;
            }
        } catch (SQLException e) {
            throw DBException.traduzir("buscar o usuario " + id, e);
        }
    }

    static Usuario mapear(ResultSet rs) throws SQLException {
        Usuario usuario = new Usuario();
        usuario.setId(rs.getLong("usuario_id"));
        usuario.setCodigo(rs.getString("usuario_code"));
        usuario.setCpf(rs.getString("cpf"));
        usuario.setNome(rs.getString("usuario_nome"));
        usuario.setEmail(rs.getString("email"));
        usuario.setSenha(rs.getString("senha"));
        usuario.setTelefone(rs.getString("telefone"));
        usuario.setEmailVerificado("S".equals(rs.getString("email_verificado")));
        usuario.setDataNascimento(rs.getDate("dt_nascimento").toLocalDate());
        return usuario;
    }
}
