package com.fintech;

import com.fintech.dao.BancoDAO;
import com.fintech.dao.CategoriaDAO;
import com.fintech.dao.ContaFinanceiraDAO;
import com.fintech.dao.InvestimentoDAO;
import com.fintech.dao.TransacaoDAO;
import com.fintech.dao.UsuarioDAO;
import com.fintech.exception.DBException;
import com.fintech.model.Banco;
import com.fintech.model.Categoria;
import com.fintech.model.ContaFinanceira;
import com.fintech.model.Investimento;
import com.fintech.model.TipoConta;
import com.fintech.model.TipoInvestimento;
import com.fintech.model.Transacao;
import com.fintech.model.Usuario;
import com.fintech.util.CodigoGenerator;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Testes da camada DAO no Oracle da FIAP.
 * Para cada entidade (Usuario, ContaFinanceira, Transacao e Investimento):
 * cadastra 5 registros com insert() e em seguida lista tudo com getAll().
 *
 * Pre-requisito: tabelas criadas com sql/01_ddl_oracle.sql e senha preenchida em db.properties.
 */
public class Teste {

    private static final UsuarioDAO usuarioDAO = new UsuarioDAO();
    private static final ContaFinanceiraDAO contaDAO = new ContaFinanceiraDAO();
    private static final TransacaoDAO transacaoDAO = new TransacaoDAO();
    private static final InvestimentoDAO investimentoDAO = new InvestimentoDAO();

    public static void main(String[] args) {
        try {
            List<Banco> bancos = new BancoDAO().getAll();
            List<Categoria> categorias = new CategoriaDAO().getAll();

            List<Usuario> usuarios = testarUsuarios();
            List<ContaFinanceira> contas = testarContas(usuarios, bancos);
            testarTransacoes(contas, categorias);
            testarInvestimentos(contas);

            System.out.println();
            System.out.println("Testes concluidos com sucesso.");
        } catch (DBException e) {
            System.err.println();
            System.err.println("[ERRO DE BANCO] " + e.getMessage());
            if (e.getCause() != null) {
                System.err.println("Detalhe tecnico: " + e.getCause().getMessage());
            }
        } catch (IllegalArgumentException | IllegalStateException e) {
            System.err.println();
            System.err.println("[ERRO DE VALIDACAO] " + e.getMessage());
        }
    }

    // ─────────────────────────────────────────────
    //  USUARIOS
    // ─────────────────────────────────────────────
    private static List<Usuario> testarUsuarios() {
        titulo("USUARIOS - insert()");
        List<Usuario> novos = List.of(
                novoUsuario("Ana Souza", "11 98765-4321", LocalDate.of(1995, 3, 14)),
                novoUsuario("Bruno Lima", "11 97654-3210", LocalDate.of(1990, 7, 2)),
                novoUsuario("Carla Mendes", "21 99876-5432", LocalDate.of(1988, 11, 25)),
                novoUsuario("Diego Rocha", "31 98888-1111", LocalDate.of(2000, 1, 9)),
                novoUsuario("Elisa Prado", "41 97777-2222", LocalDate.of(1998, 5, 30)));

        for (Usuario usuario : novos) {
            usuarioDAO.insert(usuario);
            System.out.println("Cadastrado: " + usuario);
        }

        titulo("USUARIOS - getAll()");
        imprimir(usuarioDAO.getAll());
        return novos;
    }

    private static Usuario novoUsuario(String nome, String telefone, LocalDate nascimento) {
        String codigo = CodigoGenerator.gerar("US");
        // CPF e e-mail sao UNIQUE: o codigo aleatorio permite rodar o teste varias vezes.
        String email = nome.toLowerCase().replace(' ', '.') + "." + codigo.toLowerCase() + "@email.com";
        return new Usuario(codigo, gerarCpf(), nome, email, "senha123", telefone, nascimento);
    }

    private static String gerarCpf() {
        ThreadLocalRandom r = ThreadLocalRandom.current();
        return String.format("%03d.%03d.%03d-%02d", r.nextInt(1000), r.nextInt(1000), r.nextInt(1000), r.nextInt(100));
    }

    // ─────────────────────────────────────────────
    //  CONTAS FINANCEIRAS
    // ─────────────────────────────────────────────
    private static List<ContaFinanceira> testarContas(List<Usuario> usuarios, List<Banco> bancos) {
        titulo("CONTAS FINANCEIRAS - insert()");
        Banco bb = buscarBanco(bancos, "BCO001");
        Banco nubank = buscarBanco(bancos, "BCO260");
        Banco itau = buscarBanco(bancos, "BCO341");

        List<ContaFinanceira> novas = List.of(
                new ContaFinanceira(CodigoGenerator.gerar("CF"), usuarios.get(0), nubank, TipoConta.CORRENTE, 2500.00, true),
                new ContaFinanceira(CodigoGenerator.gerar("CF"), usuarios.get(1), itau, TipoConta.CORRENTE, 4200.50, true),
                new ContaFinanceira(CodigoGenerator.gerar("CF"), usuarios.get(2), bb, TipoConta.POUPANCA, 10000.00, true),
                new ContaFinanceira(CodigoGenerator.gerar("CF"), usuarios.get(3), nubank, TipoConta.INVESTIMENTO, 15000.00, true),
                new ContaFinanceira(CodigoGenerator.gerar("CF"), usuarios.get(4), itau, TipoConta.CORRENTE, 1800.00, true));

        for (ContaFinanceira conta : novas) {
            contaDAO.insert(conta);
            System.out.println("Cadastrada: " + conta);
        }

        titulo("CONTAS FINANCEIRAS - getAll()");
        imprimir(contaDAO.getAll());
        return novas;
    }

    private static Banco buscarBanco(List<Banco> bancos, String codigo) {
        return bancos.stream()
                .filter(b -> b.getCodigo().equals(codigo))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Banco " + codigo + " nao encontrado. Rode a carga de dominio do sql/01_ddl_oracle.sql"));
    }

    // ─────────────────────────────────────────────
    //  TRANSACOES (RECEITAS E DESPESAS)
    // ─────────────────────────────────────────────
    private static void testarTransacoes(List<ContaFinanceira> contas, List<Categoria> categorias) {
        titulo("TRANSACOES (RECEITAS/DESPESAS) - insert()");
        Categoria salario = buscarCategoria(categorias, "CAT001");
        Categoria freelance = buscarCategoria(categorias, "CAT002");
        Categoria alimentacao = buscarCategoria(categorias, "CAT003");
        Categoria moradia = buscarCategoria(categorias, "CAT004");

        List<Transacao> novas = List.of(
                new Transacao(CodigoGenerator.gerar("TR"), contas.get(0), salario, "Salario de setembro",
                        5200.00, LocalDate.of(2026, 10, 5), "Empresa XPTO Ltda", true),
                new Transacao(CodigoGenerator.gerar("TR"), contas.get(1), freelance, "Projeto de site institucional",
                        1800.00, LocalDate.of(2026, 10, 7), "Cliente Padaria Bom Pao", false),
                new Transacao(CodigoGenerator.gerar("TR"), contas.get(0), alimentacao, "Compra do mes",
                        650.35, LocalDate.of(2026, 10, 8), "Supermercado Dia a Dia", false),
                new Transacao(CodigoGenerator.gerar("TR"), contas.get(2), moradia, "Aluguel de outubro",
                        1500.00, LocalDate.of(2026, 10, 10), "Imobiliaria Central", true),
                new Transacao(CodigoGenerator.gerar("TR"), contas.get(4), alimentacao, "Jantar de aniversario",
                        210.90, LocalDate.of(2026, 10, 11), "Restaurante Sabor & Arte", false));

        for (Transacao transacao : novas) {
            transacaoDAO.insert(transacao);
            System.out.println("Cadastrada: " + transacao);
        }

        titulo("TRANSACOES (RECEITAS/DESPESAS) - getAll()");
        List<Transacao> todas = transacaoDAO.getAll();
        imprimir(todas);

        double receitas = todas.stream().filter(Transacao::isReceita).mapToDouble(t -> Math.abs(t.getValor())).sum();
        double despesas = todas.stream().filter(t -> !t.isReceita()).mapToDouble(t -> Math.abs(t.getValor())).sum();
        System.out.printf("Total de receitas: R$ %.2f | Total de despesas: R$ %.2f | Saldo: R$ %.2f%n",
                receitas, despesas, receitas - despesas);
    }

    private static Categoria buscarCategoria(List<Categoria> categorias, String codigo) {
        return categorias.stream()
                .filter(c -> c.getCodigo().equals(codigo))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Categoria " + codigo + " nao encontrada. Rode a carga de dominio do sql/01_ddl_oracle.sql"));
    }

    // ─────────────────────────────────────────────
    //  INVESTIMENTOS
    // ─────────────────────────────────────────────
    private static void testarInvestimentos(List<ContaFinanceira> contas) {
        titulo("INVESTIMENTOS - insert()");
        List<Investimento> novos = List.of(
                novoInvestimento(contas.get(0), "CDB Nubank 110% CDI", TipoInvestimento.CDB,
                        1000.00, 11.50, LocalDate.of(2026, 9, 1), LocalDate.of(2028, 9, 1)),
                novoInvestimento(contas.get(1), "Tesouro Selic 2029", TipoInvestimento.TESOURO_DIRETO,
                        2000.00, 10.75, LocalDate.of(2026, 9, 15), LocalDate.of(2029, 3, 1)),
                novoInvestimento(contas.get(2), "LCI Banco do Brasil", TipoInvestimento.LCI,
                        5000.00, 9.80, LocalDate.of(2026, 8, 20), LocalDate.of(2027, 8, 20)),
                novoInvestimento(contas.get(3), "Fundo Imobiliario HGLG11", TipoInvestimento.FII,
                        3000.00, null, LocalDate.of(2026, 10, 2), null),
                novoInvestimento(contas.get(4), "Acoes ITUB4", TipoInvestimento.ACOES,
                        800.00, null, LocalDate.of(2026, 10, 9), null));

        for (Investimento investimento : novos) {
            investimentoDAO.insert(investimento);
            System.out.println("Cadastrado: " + investimento);
        }

        titulo("INVESTIMENTOS - getAll()");
        imprimir(investimentoDAO.getAll());
    }

    private static Investimento novoInvestimento(ContaFinanceira conta, String nome, TipoInvestimento tipo,
                                                 double valor, Double rentabilidade,
                                                 LocalDate aplicacao, LocalDate vencimento) {
        return new Investimento(CodigoGenerator.gerar("IN"), conta.getTitular(), conta, nome, tipo,
                valor, rentabilidade, aplicacao, vencimento);
    }

    // ─────────────────────────────────────────────
    //  SAIDA
    // ─────────────────────────────────────────────
    private static void titulo(String texto) {
        System.out.println();
        System.out.println("=== " + texto + " ===");
    }

    private static void imprimir(List<?> registros) {
        registros.forEach(System.out::println);
        System.out.println("Total de registros: " + registros.size());
    }
}
