package com.enterprise.gustadev.fintech_app.adapters.in.web.seguranca;

import com.enterprise.gustadev.fintech_app.domain.auditoriaevento.model.AuditoriaEvento;
import com.enterprise.gustadev.fintech_app.domain.auditoriaevento.port.AuditoriaEventoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.AcaoAuditoria;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.OrigemAuditoria;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.OffsetDateTime;

/**
 * Trilha de auditoria (tabela {@code auditoria_eventos}) das ações sensíveis: login,
 * falha de login, troca de senha, estorno e cancelamento. Atende LGPD art. 37
 * (registro das operações de tratamento) e serve de evidência em disputa de transação.
 *
 * <p>Nunca grava senha, token ou conteúdo de extrato — só IDs, a ação e metadados.
 * Falha ao auditar é logada e NÃO derruba a operação principal.
 */
@Component
public class RegistroAuditoria {

    private static final Logger log = LoggerFactory.getLogger(RegistroAuditoria.class);
    private static final int TAMANHO_MAXIMO_DADOS = 500;
    private static final SecureRandom CORRELACAO = new SecureRandom();

    private final AuditoriaEventoRepositoryPort repository;

    public RegistroAuditoria(AuditoriaEventoRepositoryPort repository) {
        this.repository = repository;
    }

    public void registrar(Long usuarioId, String usuarioCode, String entidade, Long entidadeId,
                          AcaoAuditoria acao, String dados, HttpServletRequest request) {
        try {
            String dadosLimitados = dados == null ? null
                    : dados.substring(0, Math.min(dados.length(), TAMANHO_MAXIMO_DADOS));
            AuditoriaEvento evento = new AuditoriaEvento(CORRELACAO.nextLong(Long.MAX_VALUE), usuarioId, usuarioCode,
                    entidade, entidadeId == null ? 0L : entidadeId,
                    acao, dadosLimitados, request == null ? null : request.getRemoteAddr(), OrigemAuditoria.web);
            evento.setCriadoEm(OffsetDateTime.now());
            if (request != null) {
                String userAgent = request.getHeader("User-Agent");
                evento.setUserAgent(userAgent == null ? null
                        : userAgent.substring(0, Math.min(userAgent.length(), 255)));
            }
            repository.salvar(evento);
        } catch (RuntimeException e) {
            log.warn("Falha ao registrar auditoria {} de {}#{}: {}", acao, entidade, entidadeId, e.getClass().getSimpleName());
        }
    }
}
