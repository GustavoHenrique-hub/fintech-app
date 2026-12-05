package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.ContaFinanceira;
import com.fintech.model.Investimento;
import com.fintech.model.TipoInvestimento;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class InvestimentoDAO {

    private static final String SQL_INSERT = "INSERT INTO t_fin_investimentos "
            + "(investimento_code, usuario_id, usuario_code, conta_id, conta_code, nome, tipo, "
            + "valor_aplicado, rentabilidade_aa, data_aplicacao, data_vencimento, status) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    private static final String SQL_SELECT_ALL = "SELECT i.investimento_id, i.investimento_code, "
            + "i.usuario_id AS investidor_id, i.nome AS investimento_nome, i.tipo AS investimento_tipo, "
            + "i.valor_aplicado, i.rentabilidade_aa, i.data_aplicacao, i.data_vencimento, i.status, "
            + ContaFinanceiraDAO.COLUNAS
            + " FROM t_fin_investimentos i"
            + " JOIN t_fin_contas_financeiras c ON c.conta_id = i.conta_id" + ContaFinanceiraDAO.JOINS
            + " ORDER BY i.data_aplicacao, i.investimento_id";

    private final UsuarioDAO usuarioDAO = new UsuarioDAO();

    public void insert(Investimento investimento) {
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_INSERT, new String[]{"INVESTIMENTO_ID"})) {

            stmt.setString(1, investimento.getCodigo());
            stmt.setLong(2, investimento.getUsuario().getId());
            stmt.setString(3, investimento.getUsuario().getCodigo());
            stmt.setLong(4, investimento.getConta().getId());
            stmt.setString(5, investimento.getConta().getCodigo());
            stmt.setString(6, investimento.getNome());
            stmt.setString(7, investimento.getTipo().name());
            stmt.setDouble(8, investimento.getValorAplicado());
            if (investimento.getRentabilidadeAoAno() == null) {
                stmt.setNull(9, Types.NUMERIC);
            } else {
                stmt.setDouble(9, investimento.getRentabilidadeAoAno());
            }
            stmt.setDate(10, Date.valueOf(investimento.getDataAplicacao()));
            if (investimento.getDataVencimento() == null) {
                stmt.setNull(11, Types.DATE);
            } else {
                stmt.setDate(11, Date.valueOf(investimento.getDataVencimento()));
            }
            stmt.setString(12, investimento.getStatus());
            stmt.executeUpdate();

            try (ResultSet chaves = stmt.getGeneratedKeys()) {
                if (chaves.next()) {
                    investimento.setId(chaves.getLong(1));
                }
            }
        } catch (SQLException e) {
            throw DBException.traduzir("cadastrar o investimento " + investimento.getNome(), e);
        }
    }

    public List<Investimento> getAll() {
        List<Investimento> investimentos = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                ContaFinanceira conta = ContaFinanceiraDAO.mapear(rs);
                long investidorId = rs.getLong("investidor_id");

                Investimento investimento = new Investimento();
                investimento.setId(rs.getLong("investimento_id"));
                investimento.setCodigo(rs.getString("investimento_code"));
                investimento.setConta(conta);
                // Normalmente o investidor e o titular da conta; se nao for, busca o usuario.
                investimento.setUsuario(conta.getTitular().getId() == investidorId
                        ? conta.getTitular()
                        : usuarioDAO.buscarPorId(investidorId));
                investimento.setNome(rs.getString("investimento_nome"));
                investimento.setTipo(TipoInvestimento.valueOf(rs.getString("investimento_tipo")));
                investimento.setValorAplicado(rs.getDouble("valor_aplicado"));
                double rentabilidade = rs.getDouble("rentabilidade_aa");
                investimento.setRentabilidadeAoAno(rs.wasNull() ? null : rentabilidade);
                investimento.setDataAplicacao(rs.getDate("data_aplicacao").toLocalDate());
                Date vencimento = rs.getDate("data_vencimento");
                investimento.setDataVencimento(vencimento == null ? null : vencimento.toLocalDate());
                investimento.setStatus(rs.getString("status"));
                investimentos.add(investimento);
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar os investimentos", e);
        }
        return investimentos;
    }
}
