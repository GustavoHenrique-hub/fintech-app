package com.enterprise.gustadev.fintech_app.config.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

/**
 * Filtro HTTP responsável por inicializar o {@link LogContexto} (MDC com {@code reqId},
 * endpoint e origem do cliente) antes dos demais filtros de negócio e registrar um resumo
 * enxuto ao final de cada requisição com status, tempo e quantidade de consultas SQL.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class RequisicaoLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger("HTTP");

    private final boolean enabled;

    /**
     * Cria o filtro de logging HTTP.
     *
     * @param enabled habilita o log resumido de requisições ({@code app.logging.http.enabled})
     */
    public RequisicaoLoggingFilter(@Value("${app.logging.http.enabled:true}") boolean enabled) {
        this.enabled = enabled;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = extrairCaminho(request);
        return "OPTIONS".equalsIgnoreCase(request.getMethod())
                || path.equals("/actuator/health")
                || path.startsWith("/actuator/health/")
                || path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String method = request.getMethod();
        String path = extrairCaminho(request);
        String reqId = LogContexto.iniciarRequisicao(
                request.getHeader(LogContexto.HEADER_REQUEST_ID),
                method,
                path,
                request.getHeader(LogContexto.HEADER_CLIENT_ORIGIN)
        );
        response.setHeader(LogContexto.HEADER_REQUEST_ID, reqId);

        long inicioNanos = System.nanoTime();
        try {
            filterChain.doFilter(request, response);
        } finally {
            if (enabled) {
                registrarResumo(method, path, response.getStatus(), inicioNanos);
            }
            LogContexto.limpar();
        }
    }

    private void registrarResumo(String method, String path, int status, long inicioNanos) {
        long duracaoMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - inicioNanos);
        int totalSql = LogContexto.totalSqlExecutados();
        String clientOrigin = LogContexto.clientOrigin();

        StringBuilder msg = new StringBuilder(128);
        msg.append(method).append(' ').append(path)
                .append(" -> ").append(status)
                .append(" (").append(duracaoMs).append("ms");
        if (totalSql > 0) {
            msg.append(" | ").append(totalSql).append(totalSql == 1 ? " SQL" : " SQLs");
        }
        msg.append(')');

        if (clientOrigin != null && !clientOrigin.isEmpty()) {
            msg.append(" | cliente=").append(clientOrigin);
        }

        if (status >= 500) {
            log.error("{}", msg);
        } else if (status >= 400) {
            log.warn("{}", msg);
        } else {
            log.info("{}", msg);
        }
    }

    private static String extrairCaminho(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contexto = request.getContextPath();
        if (contexto != null && !contexto.isEmpty() && uri.startsWith(contexto)) {
            uri = uri.substring(contexto.length());
        }
        return uri == null || uri.isEmpty() ? "/" : uri;
    }
}
