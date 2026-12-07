package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Cabeçalhos de segurança em TODA resposta da API (inclusive 401/404 dos filtros).
 *
 * <p>A API só devolve JSON, então a CSP é a mais restritiva possível; a exceção é a
 * Swagger UI (só existe fora de prd), que precisa carregar os próprios scripts.
 * HSTS só é enviado quando a requisição chegou por HTTPS (direto ou via proxy com
 * {@code X-Forwarded-Proto}, tratado por {@code server.forward-headers-strategy}).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CabecalhosSegurancaFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        response.setHeader("Referrer-Policy", "no-referrer");
        response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
        response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
        response.setHeader("Cross-Origin-Resource-Policy", "same-origin");

        String uri = request.getRequestURI();
        boolean documentacao = uri.startsWith("/swagger-ui") || uri.startsWith("/v3/api-docs");
        if (!documentacao) {
            response.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
            // Respostas da API carregam dados financeiros: nada de cache em proxy/navegador.
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("Pragma", "no-cache");
        }
        if (request.isSecure()) {
            response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
        }
        filterChain.doFilter(request, response);
    }
}
