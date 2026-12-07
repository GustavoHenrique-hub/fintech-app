package com.enterprise.gustadev.fintech_app.application.notificacao.usecase;

import com.enterprise.gustadev.fintech_app.domain.notificacao.model.Notificacao;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorEmailPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.EnviadorPushPort;
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.NotificacaoRepositoryPort;
import com.enterprise.gustadev.fintech_app.domain.shared.enums.CanalNotificacao;
import com.enterprise.gustadev.fintech_app.domain.usuario.model.Usuario;
import com.enterprise.gustadev.fintech_app.domain.usuario.ports.UsuarioRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Orquestra o registro e o disparo real de notificações Push (FCM) e E-mail (Firebase)
 * para os usuários do aplicativo.
 *
 * <p>Funciona em dois modos complementares:
 * <ul>
 *   <li><b>Direto ({@link #notificarUsuario}):</b> chamado pelas regras de negócio
 *       (ex.: rotina da meia-noite de débito automático das caixinhas) para salvar e
 *       disparar push + e-mail imediatamente.</li>
 *   <li><b>Fila/Outbox ({@link #processarPendentes}):</b> reprocessa automaticamente
 *       qualquer {@link Notificacao} pendente (com {@code enviada=false} e até 3 tentativas),
 *       inclusive notificações criadas via {@code CriarNotificacaoUseCase}.</li>
 * </ul>
 */
public class DispararNotificacaoFirebaseUseCase implements DisparadorNotificacaoPort {

    private static final Logger log = LoggerFactory.getLogger(DispararNotificacaoFirebaseUseCase.class);
    private static final short MAX_TENTATIVAS = 3;

    private final NotificacaoRepositoryPort notificacaoRepository;
    private final UsuarioRepositoryPort usuarioRepository;
    private final EnviadorPushPort enviadorPush;
    private final EnviadorEmailPort enviadorEmail;

    public DispararNotificacaoFirebaseUseCase(
            NotificacaoRepositoryPort notificacaoRepository,
            UsuarioRepositoryPort usuarioRepository,
            EnviadorPushPort enviadorPush,
            EnviadorEmailPort enviadorEmail) {
        this.notificacaoRepository = notificacaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.enviadorPush = enviadorPush;
        this.enviadorEmail = enviadorEmail;
    }

    @Override
    public void notificarUsuario(Long usuarioId,
                                 String usuarioCode,
                                 String tipo,
                                 String titulo,
                                 String mensagem,
                                 Map<String, String> dadosExtras) {
        Usuario usuario = usuarioRepository.buscarPorId(usuarioId).orElse(null);
        String code = (usuarioCode != null && !usuarioCode.isBlank())
                ? usuarioCode
                : (usuario != null ? usuario.getUsuarioCode() : null);

        Map<String, String> dados = new HashMap<>(dadosExtras != null ? dadosExtras : Map.of());
        dados.putIfAbsent("tipo", tipo != null ? tipo : "GERAL");

        Notificacao notifPush = notificacaoRepository.salvar(
                new Notificacao(usuarioId, code, CanalNotificacao.push, tipo, titulo, mensagem));
        despachar(notifPush, usuario, dados);

        Notificacao notifEmail = notificacaoRepository.salvar(
                new Notificacao(usuarioId, code, CanalNotificacao.email, tipo, titulo, mensagem));
        despachar(notifEmail, usuario, dados);
    }

    /** Processa notificações pendentes (push ou email) na fila de saída. */
    public int processarPendentes() {
        List<Notificacao> pendentes = notificacaoRepository.listarNaoEnviadas();
        int processadas = 0;
        for (Notificacao n : pendentes) {
            if (n.getTentativas() >= MAX_TENTATIVAS) continue;
            if (n.getCanal() != CanalNotificacao.push && n.getCanal() != CanalNotificacao.email) continue;

            Usuario usuario = n.getUsuarioId() != null
                    ? usuarioRepository.buscarPorId(n.getUsuarioId()).orElse(null)
                    : null;
            despachar(n, usuario, Map.of("tipo", n.getTipo() != null ? n.getTipo() : "GERAL"));
            processadas++;
        }
        return processadas;
    }

    private void despachar(Notificacao n, Usuario usuario, Map<String, String> dados) {
        n.setTentativas((short) (n.getTentativas() + 1));
        try {
            if (n.getCanal() == CanalNotificacao.push) {
                enviadorPush.enviarParaUsuario(n.getUsuarioId(), n.getTitulo(), n.getMensagem(), dados);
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
            log.warn("Erro ao despachar notificação id={} canal={} (tentativa {}): {}",
                    n.getId(), n.getCanal(), n.getTentativas(), e.getMessage());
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
