package com.fintech.dao;

import com.fintech.exception.DBException;
import com.fintech.model.Transacao;

import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/** Receitas e despesas (T_FIN_TRANSACOES). */
public class TransacaoDAO {

    private static final String SQL_INSERT = "INSERT INTO t_fin_transacoes "
            + "(transacoes_code, conta_id, conta_code, categoria_id, categoria_code, descricao, valor, "
            + "data_transacao, estabelecimento, origem, status_revisao, recorrente) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', 'CONFIRMADA', ?)";

    private static final String SQL_ATUALIZA_SALDO = "UPDATE t_fin_contas_financeiras "
            + "SET saldo_atual = saldo_atual + ?, atualizado_em = SYSTIMESTAMP WHERE conta_id = ?";

    private static final String SQL_SELECT_ALL = "SELECT t.transacoes_id, t.transacoes_code, t.descricao, "
            + "t.valor, t.data_transacao, t.estabelecimento, t.recorrente, "
            + ContaFinanceiraDAO.COLUNAS + ", " + CategoriaDAO.COLUNAS
            + " FROM t_fin_transacoes t"
            + " JOIN t_fin_contas_financeiras c ON c.conta_id = t.conta_id" + ContaFinanceiraDAO.JOINS
            + " JOIN t_fin_categorias cat ON cat.categoria_id = t.categoria_id"
            + " WHERE t.deleted_at IS NULL ORDER BY t.data_transacao, t.transacoes_id";

    /**
     * Grava a transacao e aplica o valor no saldo da conta na mesma transacao do banco:
     * se qualquer um dos comandos falhar, nada e gravado (rollback).
     */
    public void insert(Transacao transacao) {
        try (Connection conn = ConnectionManager.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement insert = conn.prepareStatement(SQL_INSERT, new String[]{"TRANSACOES_ID"});
                 PreparedStatement saldo = conn.prepareStatement(SQL_ATUALIZA_SALDO)) {

                insert.setString(1, transacao.getCodigo());
                insert.setLong(2, transacao.getConta().getId());
                insert.setString(3, transacao.getConta().getCodigo());
                insert.setLong(4, transacao.getCategoria().getId());
                insert.setString(5, transacao.getCategoria().getCodigo());
                insert.setString(6, transacao.getDescricao());
                insert.setDouble(7, transacao.getValor());
                insert.setDate(8, Date.valueOf(transacao.getDataTransacao()));
                insert.setString(9, transacao.getEstabelecimento());
                insert.setString(10, transacao.isRecorrente() ? "S" : "N");
                insert.executeUpdate();

                try (ResultSet chaves = insert.getGeneratedKeys()) {
                    if (chaves.next()) {
                        transacao.setId(chaves.getLong(1));
                    }
                }

                double impacto = transacao.isReceita()
                        ? Math.abs(transacao.getValor())
                        : -Math.abs(transacao.getValor());
                saldo.setDouble(1, impacto);
                saldo.setLong(2, transacao.getConta().getId());
                saldo.executeUpdate();

                conn.commit();
                transacao.getConta().setSaldoAtual(transacao.getConta().getSaldoAtual() + impacto);
            } catch (SQLException e) {
                conn.rollback();
                transacao.setId(null);
                throw e;
            }
        } catch (SQLException e) {
            throw DBException.traduzir("cadastrar a transacao " + transacao.getCodigo(), e);
        }
    }

    public List<Transacao> getAll() {
        List<Transacao> transacoes = new ArrayList<>();
        try (Connection conn = ConnectionManager.getConnection();
             PreparedStatement stmt = conn.prepareStatement(SQL_SELECT_ALL);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                Transacao transacao = new Transacao();
                transacao.setId(rs.getLong("transacoes_id"));
                transacao.setCodigo(rs.getString("transacoes_code"));
                transacao.setConta(ContaFinanceiraDAO.mapear(rs));
                transacao.setCategoria(CategoriaDAO.mapear(rs));
                transacao.setDescricao(rs.getString("descricao"));
                transacao.setValor(rs.getDouble("valor"));
                transacao.setDataTransacao(rs.getDate("data_transacao").toLocalDate());
                transacao.setEstabelecimento(rs.getString("estabelecimento"));
                transacao.setRecorrente("S".equals(rs.getString("recorrente")));
                transacoes.add(transacao);
            }
        } catch (SQLException e) {
            throw DBException.traduzir("listar as transacoes", e);
        }
        return transacoes;
    }
}
