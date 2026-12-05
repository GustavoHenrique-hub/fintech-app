package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.ContaFinanceira;
import com.fintech.model.TipoConta;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ContaFinanceiraDAO {

    /** Colunas da conta (alias "c") + titular ("u") + banco ("b"). */
    static final String COLUNAS = "c.conta_id, c.conta_code, c.tipo AS conta_tipo, c.saldo_inicial, "
            + "c.saldo_atual, c.padrao AS conta_padrao, c.ativa, "
            + UsuarioDAO.COLUNAS + ", " + BancoDAO.COLUNAS;

    /** JOINs necessarios para montar a conta completa; "c" deve ser ligado pela consulta que usar. */
    static final String JOINS = " JOIN t_fin_usuarios u ON u.usuario_id = c.usuario_id"
            + " JOIN t_fin_bancos b ON b.banco_id = c.banco_id";

    private static final String SQL_INSERT = "INSERT INTO t_fin_contas_financeiras "
            + "(conta_code, usuario_id, usuario_code, banco_id, banco_code, tipo, "
            + "saldo_inicial, saldo_atual, padrao, ativa) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    private static final String SQL_SELECT_ALL = "SELECT " + COLUNAS
            + " FROM t_fin_contas_financeiras c" + JOINS
            + " WHERE c.ind_delete = 'N' ORDER BY c.conta_id";

    public void insert(ContaFinanceira conta) {
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_INSERT, new String[]{"CONTA_ID"})) {

            stmt.setString(1, conta.getCodigo());
            stmt.setLong(2, conta.getTitular().getId());
            stmt.setString(3, conta.getTitular().getCodigo());
            stmt.setLong(4, conta.getBanco().getId());
            stmt.setString(5, conta.getBanco().getCodigo());
            stmt.setString(6, conta.getTipo().getValorBanco());
            stmt.setDouble(7, conta.getSaldoInicial());
            stmt.setDouble(8, conta.getSaldoAtual());
            stmt.setString(9, conta.isPadrao() ? "S" : "N");
            stmt.setString(10, conta.isAtiva() ? "S" : "N");
            stmt.executeUpdate();

            try (ResultSet chaves = stmt.getGeneratedKeys()) {
                if (chaves.next()) {
                    conta.setId(chaves.getLong(1));
                }
            }
        } catch (SQLException e) {
            throw DBException.traduzir("cadastrar a conta " + conta.getCodigo(), e);
        }
    }

    public List<ContaFinanceira> getAll() {
        List<ContaFinanceira> contas = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                contas.add(mapear(rs));
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar as contas", e);
        }
        return contas;
    }

    static ContaFinanceira mapear(ResultSet rs) throws SQLException {
        ContaFinanceira conta = new ContaFinanceira();
        conta.setId(rs.getLong("conta_id"));
        conta.setCodigo(rs.getString("conta_code"));
        conta.setTitular(UsuarioDAO.mapear(rs));
        conta.setBanco(BancoDAO.mapear(rs));
        conta.setTipo(TipoConta.fromBanco(rs.getString("conta_tipo")));
        conta.setSaldoInicial(rs.getDouble("saldo_inicial"));
        conta.setSaldoAtual(rs.getDouble("saldo_atual"));
        conta.setPadrao("S".equals(rs.getString("conta_padrao")));
        conta.setAtiva("S".equals(rs.getString("ativa")));
        return conta;
    }
}
