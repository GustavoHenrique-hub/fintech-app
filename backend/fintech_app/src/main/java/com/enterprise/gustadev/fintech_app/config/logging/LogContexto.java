package com.enterprise.gustadev.fintech_app.config.logging;

import org.slf4j.MDC;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;

/**
 * Mantém o contexto de rastreio da requisição atual (MDC + contador de consultas SQL).
 *
 * <p>Permite correlacionar logs HTTP, logs de negócio e consultas SQL do Hibernate pelo
 * mesmo {@code reqId}, além de exibir qual tela/ação do front-end ou mobile originou
 * a chamada. Todos os cabeçalhos externos são sanitizados para evitar log injection.
 */
public final class LogContexto {

    public static final String HEADER_REQUEST_ID = "X-Request-Id";
    public static final String HEADER_CLIENT_ORIGIN = "X-Client-Origin";

    public static final String MDC_REQ_ID = "reqId";
    public static final String MDC_ENDPOINT = "endpoint";
    public static final String MDC_CLIENT_ORIGIN = "clientOrigin";

    private static final int MAX_REQ_ID = 32;
    private static final int MAX_CLIENT_ORIGIN = 160;
    private static final Pattern REQ_ID_VALIDO = Pattern.compile("^[A-Za-z0-9._-]{1,32}$");
    private static final Pattern CARACTERES_CONTROLE = Pattern.compile("[\\r\\n\\t\\p{Cntrl}]+");
    private static final Pattern ESPACOS_MULTIPLOS = Pattern.compile("\\s{2,}");

    private static final ThreadLocal<AtomicInteger> CONTADOR_SQL = new ThreadLocal<>();

    private LogContexto() {
    }

    /**
     * Inicializa o contexto de rastreio da thread para uma requisição HTTP.
     *
     * @param requestIdHeader valor recebido em {@code X-Request-Id} (opcional)
     * @param method método HTTP (ex.: {@code GET})
     * @param path caminho da requisição (ex.: {@code /transacoes})
     * @param clientOriginHeader valor recebido em {@code X-Client-Origin} (opcional)
     * @return identificador de correlação efetivamente atribuído à requisição
     */
    public static String iniciarRequisicao(String requestIdHeader,
                                           String method,
                                           String path,
                                           String clientOriginHeader) {
        String reqId = normalizarRequestId(requestIdHeader);
        String endpoint = sanitizar((method == null ? "HTTP" : method) + " " + (path == null ? "/" : path), 120);
        String clientOrigin = sanitizar(clientOriginHeader, MAX_CLIENT_ORIGIN);

        MDC.put(MDC_REQ_ID, reqId);
        if (!endpoint.isEmpty()) {
            MDC.put(MDC_ENDPOINT, endpoint);
        }
        if (!clientOrigin.isEmpty()) {
            MDC.put(MDC_CLIENT_ORIGIN, clientOrigin);
        } else {
            MDC.remove(MDC_CLIENT_ORIGIN);
        }
        CONTADOR_SQL.set(new AtomicInteger(0));
        return reqId;
    }

    /**
     * Incrementa e devolve o número sequencial da consulta SQL na requisição atual,
     * ou {@code 0} quando executada fora de uma requisição rastreada (sem vazar ThreadLocal).
     *
     * @return índice (1-based) da consulta na requisição, ou {@code 0} fora de requisição
     */
    public static int proximoSqlNumero() {
        AtomicInteger contador = CONTADOR_SQL.get();
        return contador == null ? 0 : contador.incrementAndGet();
    }

    /**
     * Informa quantas consultas SQL o Hibernate executou na requisição atual.
     *
     * @return total de consultas registradas na thread atual
     */
    public static int totalSqlExecutados() {
        AtomicInteger contador = CONTADOR_SQL.get();
        return contador == null ? 0 : contador.get();
    }

    /**
     * Retorna o {@code reqId} atual no MDC, se existir.
     *
     * @return identificador da requisição ou {@code null}
     */
    public static String reqId() {
        return MDC.get(MDC_REQ_ID);
    }

    /**
     * Retorna o endpoint atual no MDC, se existir.
     *
     * @return endpoint no formato {@code METHOD /path} ou {@code null}
     */
    public static String endpoint() {
        return MDC.get(MDC_ENDPOINT);
    }

    /**
     * Retorna a origem informada pelo cliente (front/mobile), se existir.
     *
     * @return origem sanitizada do cliente ou {@code null}
     */
    public static String clientOrigin() {
        return MDC.get(MDC_CLIENT_ORIGIN);
    }

    /**
     * Limpa o MDC e o contador de SQL da thread atual ao término da requisição.
     */
    public static void limpar() {
        MDC.remove(MDC_REQ_ID);
        MDC.remove(MDC_ENDPOINT);
        MDC.remove(MDC_CLIENT_ORIGIN);
        CONTADOR_SQL.remove();
    }

    /**
     * Sanitiza uma string recebida de cabeçalho HTTP removendo quebras de linha
     * e caracteres de controle para evitar log injection.
     *
     * @param valor texto bruto
     * @param maxLength limite máximo de caracteres
     * @return texto seguro para log (nunca {@code null})
     */
    public static String sanitizar(String valor, int maxLength) {
        if (valor == null || valor.isBlank()) {
            return "";
        }
        String semControle = CARACTERES_CONTROLE.matcher(valor).replaceAll(" ");
        String normalizado = ESPACOS_MULTIPLOS.matcher(semControle.trim()).replaceAll(" ");
        if (normalizado.length() > maxLength) {
            return normalizado.substring(0, maxLength);
        }
        return normalizado;
    }

    private static String normalizarRequestId(String header) {
        if (header != null) {
            String trimmed = header.trim();
            if (trimmed.length() <= MAX_REQ_ID && REQ_ID_VALIDO.matcher(trimmed).matches()) {
                return trimmed;
            }
        }
        return UUID.randomUUID().toString().substring(0, 8);
    }
}
