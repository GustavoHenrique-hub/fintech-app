package com.enterprise.gustadev.fintech_app.config.logging;

import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Intercepta toda instrução SQL preparada pelo Hibernate (somente quando habilitado,
 * por padrão no perfil {@code dev}) e registra um log legível contendo:
 * <ul>
 *   <li>número sequencial da consulta na requisição e tipo da operação ({@code SELECT},
 *       {@code INSERT}, {@code UPDATE}, {@code DELETE} etc.);</li>
 *   <li>endpoint HTTP e origem do clique/chamada no front-end ou mobile (quando enviados
 *       em {@code X-Client-Origin});</li>
 *   <li>cadeia simplificada de chamadas Java da aplicação até o repositório, com
 *       {@code Arquivo.java:linha} clicável na IDE;</li>
 *   <li>consulta SQL compacta e legível, <b>sem valores de parâmetros</b> (preservando
 *       LGPD e evitando vazamento de senhas, tokens, CPF e valores financeiros).</li>
 * </ul>
 */
public class HibernateSqlOriginInspector implements StatementInspector {

    private static final long serialVersionUID = 1L;

    private static final Logger log = LoggerFactory.getLogger("SQL");

    private static final String PACOTE_BASE = "com.enterprise.gustadev.fintech_app.";
    private static final String PACOTE_LOGGING = "com.enterprise.gustadev.fintech_app.config.logging.";
    private static final int MAX_HOPS_CADEIA = 4;
    private static final int LIMITE_SQL_LINHA_UNICA = 115;

    private static final StackWalker STACK_WALKER = StackWalker.getInstance();
    private static final Pattern ESPACOS = Pattern.compile("\\s+");
    private static final Pattern LAMBDA_METHOD = Pattern.compile("^lambda\\$([^$]+)\\$\\d+$");
    private static final Pattern CLAUSULAS_SQL = Pattern.compile(
            "(?i)\\s+(from|left\\s+outer\\s+join|left\\s+join|inner\\s+join|right\\s+join|"
                    + "cross\\s+join|join|where|group\\s+by|having|order\\s+by|limit|offset|set|values)\\s+"
    );

    @Override
    public String inspect(String sql) {
        if (sql == null || sql.isBlank()) {
            return sql;
        }

        int numero = LogContexto.proximoSqlNumero();
        String operacao = detectarOperacao(sql);
        String origem = resolverOrigemChamada();
        String sqlFormatado = formatarSql(sql);

        String endpoint = LogContexto.endpoint();
        String clientOrigin = LogContexto.clientOrigin();

        StringBuilder cabecalho = new StringBuilder(128);
        if (numero > 0) {
            cabecalho.append('#').append(numero).append(' ');
        }
        cabecalho.append('[').append(operacao).append(']');
        if (endpoint != null && !endpoint.isEmpty()) {
            cabecalho.append(' ').append(endpoint);
        } else {
            cabecalho.append(" background");
        }
        if (clientOrigin != null && !clientOrigin.isEmpty()) {
            cabecalho.append(" | cliente=").append(clientOrigin);
        }

        log.info("{}\n  Origem : {}\n  Query  : {}", cabecalho, origem, sqlFormatado);
        return sql;
    }

    /**
     * Resolve a cadeia simplificada de chamadas dentro do pacote da aplicação que disparou
     * a consulta atual do Hibernate.
     *
     * @return descrição legível da origem (ex.: {@code Controller.metodo -> UseCase.executar -> Adapter.buscar})
     */
    public String resolverOrigemChamada() {
        List<StackWalker.StackFrame> frames = STACK_WALKER.walk(stream -> stream
                .filter(HibernateSqlOriginInspector::ehFrameDaAplicacao)
                .toList()
        );
        return formatarCadeia(frames);
    }

    static String formatarCadeia(List<StackWalker.StackFrame> framesMaisInternoPrimeiro) {
        if (framesMaisInternoPrimeiro == null || framesMaisInternoPrimeiro.isEmpty()) {
            return "Hibernate/Bootstrap";
        }

        StackWalker.StackFrame maisInterno = framesMaisInternoPrimeiro.get(0);
        List<String> hops = new ArrayList<>();
        String anterior = null;

        for (int i = framesMaisInternoPrimeiro.size() - 1; i >= 0; i--) {
            StackWalker.StackFrame frame = framesMaisInternoPrimeiro.get(i);
            String rotulo = nomeSimples(frame.getClassName()) + "." + limparNomeMetodo(frame.getMethodName());
            if (!rotulo.equals(anterior)) {
                hops.add(rotulo);
                anterior = rotulo;
            }
        }

        List<String> selecionados = resumirHops(hops);
        StringBuilder sb = new StringBuilder(128);
        sb.append(String.join(" -> ", selecionados));

        String arquivo = maisInterno.getFileName();
        int linha = maisInterno.getLineNumber();
        if (arquivo != null && linha > 0) {
            sb.append(" (").append(arquivo).append(':').append(linha).append(')');
        }
        return sb.toString();
    }

    static List<String> resumirHops(List<String> hops) {
        if (hops.size() <= MAX_HOPS_CADEIA) {
            return hops;
        }
        List<String> reduzido = new ArrayList<>(MAX_HOPS_CADEIA + 1);
        reduzido.add(hops.get(0));
        reduzido.add("...");
        for (int i = hops.size() - (MAX_HOPS_CADEIA - 1); i < hops.size(); i++) {
            reduzido.add(hops.get(i));
        }
        return Collections.unmodifiableList(reduzido);
    }

    static String detectarOperacao(String sql) {
        String trimmed = sql.trim();
        if (trimmed.isEmpty()) {
            return "SQL";
        }
        int fimPalavra = 0;
        while (fimPalavra < trimmed.length() && Character.isLetter(trimmed.charAt(fimPalavra))) {
            fimPalavra++;
        }
        if (fimPalavra == 0) {
            return "SQL";
        }
        String primeira = trimmed.substring(0, fimPalavra).toUpperCase(Locale.ROOT);
        return switch (primeira) {
            case "SELECT", "WITH" -> "SELECT";
            case "INSERT" -> "INSERT";
            case "UPDATE" -> "UPDATE";
            case "DELETE" -> "DELETE";
            case "CREATE", "ALTER", "DROP", "TRUNCATE" -> "DDL";
            default -> primeira;
        };
    }

    static String formatarSql(String sql) {
        String compacto = ESPACOS.matcher(sql.trim()).replaceAll(" ");
        if (compacto.length() <= LIMITE_SQL_LINHA_UNICA) {
            return compacto;
        }

        Matcher matcher = CLAUSULAS_SQL.matcher(compacto);
        StringBuffer sb = new StringBuffer(compacto.length() + 64);
        while (matcher.find()) {
            if (estaDentroDeLiteral(compacto, matcher.start())) {
                continue;
            }
            String clausula = matcher.group(1);
            matcher.appendReplacement(sb, Matcher.quoteReplacement("\n           " + clausula + " "));
        }
        matcher.appendTail(sb);
        return sb.toString();
    }

    private static boolean estaDentroDeLiteral(String sql, int posicao) {
        boolean dentro = false;
        for (int i = 0; i < posicao; i++) {
            if (sql.charAt(i) == '\'') {
                dentro = !dentro;
            }
        }
        return dentro;
    }

    private static boolean ehFrameDaAplicacao(StackWalker.StackFrame frame) {
        String className = frame.getClassName();
        if (!className.startsWith(PACOTE_BASE)) {
            return false;
        }
        if (className.startsWith(PACOTE_LOGGING)) {
            return false;
        }
        return !className.contains("$$") && !className.contains("$Proxy");
    }

    private static String nomeSimples(String className) {
        int ultimoPonto = className.lastIndexOf('.');
        String simples = ultimoPonto >= 0 ? className.substring(ultimoPonto + 1) : className;
        int proxyIdx = simples.indexOf("$$");
        return proxyIdx >= 0 ? simples.substring(0, proxyIdx) : simples;
    }

    private static String limparNomeMetodo(String methodName) {
        Matcher matcher = LAMBDA_METHOD.matcher(methodName);
        if (matcher.matches()) {
            return matcher.group(1);
        }
        return methodName;
    }
}
