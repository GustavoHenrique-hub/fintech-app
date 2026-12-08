package com.enterprise.gustadev.fintech_app.adapters.in.web.filter;

import com.enterprise.gustadev.fintech_app.domain.auth.model.SessaoToken;
import com.enterprise.gustadev.fintech_app.domain.auth.port.SessaoTokenRepositoryPort;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Autenticação por token de sessão opaco ({@code Authorization: Bearer <token>}).
 *
 * <p>O token que chega é convertido em SHA-256 antes da busca: o banco só guarda o hash.
 * Sessão expirada é apagada na hora e responde 401.
 *
 * <p>Rotas públicas são comparadas com o caminho <b>exato</b> (não {@code startsWith}) e
 * só valem para caminhos "limpos" — URIs com {@code ;}, {@code //}, {@code /./} ou
 * {@code /../} nunca pulam a autenticação, o que fecha truques de normalização do tipo
 * {@code /auth/login/../usuarios}.
 */
@Component
public class SessaoTokenFilter extends OncePerRequestFilter {

    public static final String ATRIBUTO_SESSAO = "sessaoToken";

    private final SessaoTokenRepositoryPort sessaoRepository;

    public SessaoTokenFilter(SessaoTokenRepositoryPort sessaoRepository) {
        this.sessaoRepository = sessaoRepository;
    }

    /** Rotas da automação (N8N): não têm usuário logado, autenticam por X-Internal-Api-Key. */
    private static final Pattern ROTAS_AUTOMACAO = Pattern.compile(
            "^/extratos/\\d+/(status|callback)$|^/usuarios/telegram/(vincular|-?\\d+)$|^/usuarios/whatsapp/\\d+$");

    /** Documentação da API — só existe quando o springdoc está ligado (desligado em prd). */
    private static final Pattern ROTAS_DOCUMENTACAO = Pattern.compile(
            "^/swagger-ui\\.html$|^/swagger-ui/[A-Za-z0-9._-]+$|^/v3/api-docs(/[A-Za-z0-9._-]+)?$|^/v3/api-docs/swagger-config$");

    private static final Pattern CAMINHO_SUSPEITO = Pattern.compile(";|//|/\\./|/\\.\\./|/\\.{1,2}$|\\\\");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = caminho(request);
        String method = request.getMethod();

        if (CAMINHO_SUSPEITO.matcher(path).find()) {
            return false; // nunca libera um caminho ambíguo
        }

        return "OPTIONS".equalsIgnoreCase(method)
                || (path.equals("/auth/login") && "POST".equalsIgnoreCase(method))
                || (path.equals("/usuarios") && "POST".equalsIgnoreCase(method))
                || path.equals("/actuator/health")
                || path.startsWith("/actuator/health/")
                || ROTAS_DOCUMENTACAO.matcher(path).matches()
                || ROTAS_AUTOMACAO.matcher(path).matches()
                // Upload dos bots (Telegram/WhatsApp) via N8N: o ExtratoController confere a
                // chave e força o modo assíncrono sempre que ela vem no request.
                || (path.equals("/extratos/upload") && "POST".equalsIgnoreCase(method)
                        && request.getHeader("X-Internal-Api-Key") != null);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            sendUnauthorized(response, "Token de autenticacao necessario");
            return;
        }

        String token = authHeader.substring(7).trim();
        if (token.isEmpty() || token.length() > 256) {
            sendUnauthorized(response, "Token invalido ou expirado");
            return;
        }

        String tokenHash = SessaoToken.hash(token);
        Optional<SessaoToken> sessao = sessaoRepository.buscarPorToken(tokenHash);

        if (sessao.isEmpty()) {
            sendUnauthorized(response, "Token invalido ou expirado");
            return;
        }
        if (sessao.get().expirou()) {
            sessaoRepository.deletarPorToken(tokenHash);
            sendUnauthorized(response, "Token invalido ou expirado");
            return;
        }

        request.setAttribute(ATRIBUTO_SESSAO, sessao.get());
        filterChain.doFilter(request, response);
    }

    private static String caminho(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contexto = request.getContextPath();
        if (contexto != null && !contexto.isEmpty() && uri.startsWith(contexto)) {
            uri = uri.substring(contexto.length());
        }
        return uri.isEmpty() ? "/" : uri;
    }

    private void sendUnauthorized(HttpServletResponse response, String mensagem) throws IOException {
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType("application/json;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"error\":\"" + mensagem + "\"}");
    }
}
