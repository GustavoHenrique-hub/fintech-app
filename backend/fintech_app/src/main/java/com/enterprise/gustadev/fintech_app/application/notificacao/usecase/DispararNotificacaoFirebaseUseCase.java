package com.enterprise.gustadev.fintech_app.application.notificacao.usecase;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanalNotificacao;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.PrioridadeNotificacao;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;

/**
 * Orquestra o registro e o disparo real de notificações Push e E-mail para os usuários.
 *
 * <p>Funciona em dois fluxos complementares:
 * <ul>
 *   <li><b>Fura-fila imediato ({@link #notificarUsuario} com prioridade ALTA/URGENTE ou {@link #despacharPorId}):</b>
 *       notificações importantes são disparadas imediatamente (de forma assíncrona quando um
 *       {@link Executor} está configurado), sem aguardar a rotina horária.</li>
 *   <li><b>Fila/Outbox horária ({@link #processarPendentes}):</b> consome periodicamente
 *       notificações pendentes ({@code enviada=false} e {@code tentativas < 3}) ordenadas
 *       por {@code prioridade DESC, criado_em ASC}, garantindo que retentativas de notificações
 *       importantes passem sempre na frente.</li>
 * </ul>
 */
public class DispararNotificacaoFirebaseUseCase implements DisparadorNotificacaoPort {

    private static final Logger log = LoggerFactory.getLogger(DispararNotificacaoFirebaseUseCase.class);
    public static final short MAX_TENTATIVAS = 3;

    private final NotificacaoRepositoryPort notificacaoRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final EnviadorPushPort enviadorPush;
    private final EnviadorEmailPort enviadorEmail;
    private final Executor fastLaneExecutor;

    public DispararNotificacaoFirebaseUseCase(
            NotificacaoRepositoryPort notificacaoRepository,
            UsuarioRepositoryPort usuarioRepository,
            EnviadorPushPort enviadorPush,
            EnviadorEmailPort enviadorEmail) {
        this(notificacaoRepository, usuarioRepository, enviadorPush, enviadorEmail, null);
    }

    public DispararNotificacaoFirebaseUseCase(
            NotificacaoRepositoryPort notificacaoRepository,
            UsuarioRepositoryPort usuarioRepository,
            EnviadorPushPort enviadorPush,
            EnviadorEmailPort enviadorEmail,
            Executor fastLaneExecutor) {
        this.notificacaoRepository = notificacaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.enviadorPush = enviadorPush;
        this.enviadorEmail = enviadorEmail;
        this.fastLaneExecutor = fastLaneExecutor;
    }

    @Override
    public void notificarUsuario(Long usuarioId,
                                 String usuarioCode,
                                 String tipo,
                                 String titulo,
                                 String mensagem,
                                 Map<String, String> dadosExtras) {
        notificarUsuario(usuarioId, usuarioCode, tipo, titulo, mensagem, dadosExtras, PrioridadeNotificacao.ALTA);
    }

    @Override
    public void notificarUsuario(Long usuarioId,
                                 String usuarioCode,
                                 String tipo,
                                 String titulo,
                                 String mensagem,
                                 Map<String, String> dadosExtras,
                                 PrioridadeNotificacao prioridade) {
        PrioridadeNotificacao prio = prioridade != null ? prioridade : PrioridadeNotificacao.NORMAL;
        Usuario usuario = usuarioRepository.buscarPorId(usuarioId).orElse(null);
        String code = (usuarioCode != null && !usuarioCode.isBlank())
                ? usuarioCode
                : (usuario != null ? usuario.getUsuarioCode() : null);

        Map<String, String> dados = new HashMap<>(dadosExtras != null ? dadosExtras : Map.of());
        dados.putIfAbsent("tipo", tipo != null ? tipo : "GERAL");

        Notificacao notifPush = notificacaoRepository.salvar(
                new Notificacao(usuarioId, code, CanalNotificacao.push, tipo, titulo, mensagem, prio));
        Notificacao notifEmail = notificacaoRepository.salvar(
                new Notificacao(usuarioId, code, CanalNotificacao.email, tipo, titulo, mensagem, prio));

        if (prio.isImportante()) {
            executarFastLane(() -> {
                despachar(notifPush, usuario, dados);
                despachar(notifEmail, usuario, dados);
            });
        }
    }

    /**
     * Dispara imediatamente uma notificação específica pelo ID (usado pelo fura-fila assíncrono).
     *
     * @return {@code true} se a tentativa de despacho foi executada.
     */
    public boolean despacharPorId(Long notificacaoId, Map<String, String> dadosExtras) {
        if (notificacaoId == null) return false;
        Notificacao n = notificacaoRepository.buscarPorId(notificacaoId).orElse(null);
        if (n == null || n.isEnviada() || n.getTentativas() >= MAX_TENTATIVAS) {
            return false;
        }
        if (n.getCanal() != CanalNotificacao.push && n.getCanal() != CanalNotificacao.email) {
            return false;
        }

        Usuario usuario = n.getUsuarioId() != null
                ? usuarioRepository.buscarPorId(n.getUsuarioId()).orElse(null)
                : null;
        Map<String, String> dados = new HashMap<>(dadosExtras != null ? dadosExtras : Map.of());
        dados.putIfAbsent("tipo", n.getTipo() != null ? n.getTipo() : "GERAL");
        despachar(n, usuario, dados);
        return true;
    }

    /**
     * Processa notificações pendentes (push ou email) na fila de saída,
     * já filtradas por {@code tentativas < MAX_TENTATIVAS} e ordenadas por
     * {@code prioridade DESC, criado_em ASC}.
     */
    public int processarPendentes() {
        List<Notificacao> pendentes = notificacaoRepository.listarPendentesParaEnvio(MAX_TENTATIVAS);
        int processadas = 0;
        for (Notificacao n : pendentes) {
            if (n.isEnviada() || n.getTentativas() >= MAX_TENTATIVAS) continue;
            if (n.getCanal() != CanalNotificacao.push && n.getCanal() != CanalNotificacao.email) continue;

            Usuario usuario = n.getUsuarioId() != null
                    ? usuarioRepository.buscarPorId(n.getUsuarioId()).orElse(null)
                    : null;
            despachar(n, usuario, Map.of("tipo", n.getTipo() != null ? n.getTipo() : "GERAL"));
            processadas++;
        }
        return processadas;
    }

    private void executarFastLane(Runnable tarefa) {
        if (fastLaneExecutor != null) {
            fastLaneExecutor.execute(tarefa);
        } else {
            tarefa.run();
        }
    }

    private void despachar(Notificacao n, Usuario usuario, Map<String, String> dados) {
        n.setTentativas((short) (n.getTentativas() + 1));
        try {
            if (n.getCanal() == CanalNotificacao.push) {
                int entregues = enviadorPush.enviarParaUsuario(n.getUsuarioId(), n.getTitulo(), n.getMensagem(), dados);
                if (entregues <= 0) {
                    throw new IllegalStateException(
                            "Nenhum dispositivo push ativo recebeu a notificação para o usuário " + n.getUsuarioId());
                }
                n.setEnviada(true);
                n.setEnviadaEm(OffsetDateTime.now());
                n.setErro(null);
            } else if (n.getCanal() == CanalNotificacao.email) {
                if (usuario == null || usuario.getEmail() == null || usuario.getEmail().isBlank()) {
                    throw new IllegalStateException("Usuário " + n.getUsuarioId() + " sem e-mail cadastrado");
                }
                String html = montarHtmlEmail(usuario.getNome(), n.getTitulo(), n.getMensagem());
                enviadorEmail.enviarEmail(usuario.getEmail(), n.getTitulo(), n.getMensagem(), html);
                n.setEnviada(true);
                n.setEnviadaEm(OffsetDateTime.now());
                n.setErro(null);
            }
        } catch (Exception e) {
            log.warn("Erro ao despachar notificação id={} canal={} prioridade={} (tentativa {}): {}",
                    n.getId(), n.getCanal(), n.getPrioridade(), n.getTentativas(), e.getMessage());
            n.setErro(e.getMessage());
        } finally {
            notificacaoRepository.salvar(n);
        }
    }

    private static String montarHtmlEmail(String nomeUsuario, String titulo, String mensagem) {
        String saudacao = (nomeUsuario != null && !nomeUsuario.isBlank()) ? "Olá, " + escaparHtml(nomeUsuario) + "!" : "Olá!";
        return """
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8fafc; color: #0f172a;">
                  <div style="background: #ffffff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
                    <div style="font-size: 13px; font-weight: 700; color: #6d28d9; letter-spacing: 0.04em; text-transform: uppercase;">FinSight · Controle Financeiro</div>
                    <h2 style="margin: 12px 0 8px; font-size: 20px; color: #0f172a;">%s</h2>
                    <p style="margin: 0 0 12px; font-size: 14px; color: #475569;">%s</p>
                    <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #1e293b;">%s</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0 16px;" />
                    <p style="margin: 0; font-size: 12px; color: #94a3b8;">Esta é uma notificação automática do aplicativo FinSight.</p>
                  </div>
                </div>
                """.formatted(escaparHtml(titulo), saudacao, escaparHtml(mensagem));
    }

    private static String escaparHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
