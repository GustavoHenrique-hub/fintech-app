package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Autentica as chamadas que o N8N faz de volta para a API ({@code /extratos/{id}/status}
 * e {@code /extratos/{id}/callback}). Essas rotas não passam pelo
 * {@code SessaoTokenFilter} — quem chama é a automação, não um usuário logado.
 *
 * <p>Dois níveis: a chave interna compartilhada ({@code X-Internal-Api-Key}) e, no
 * callback, a assinatura HMAC-SHA256 do corpo bruto ({@code X-N8N-Signature:
 * sha256=<hex>}), que garante que o payload não foi adulterado no caminho.
 *
 * <p><b>Fail-closed:</b> sem {@code n8n.internal-api-key} configurada, TODAS as chamadas da
 * automação são recusadas (antes elas passavam sem autenticação, o que deixava qualquer
 * pessoa que alcançasse a API subir extrato na conta de qualquer usuário). A assinatura
 * HMAC do callback é obrigatória quando {@code n8n.callback-secret} está configurado ou
 * quando {@code n8n.exigir-assinatura=true} (padrão em hml/prd).
 */
@Component
public class AutenticacaoCallbackN8n {

    private static final Logger log = LoggerFactory.getLogger(AutenticacaoCallbackN8n.class);
    private static final String PREFIXO_ASSINATURA = "sha256=";

    /** Chave mais curta que isso é tratada como não configurada (fácil de adivinhar). */
    static final int TAMANHO_MINIMO_CHAVE = 16;

    private final String internalApiKey;
    private final String callbackSecret;
    private final boolean exigirAssinatura;

    public AutenticacaoCallbackN8n(@Value("${n8n.internal-api-key:}") String internalApiKey,
                                    @Value("${n8n.callback-secret:}") String callbackSecret,
                                    @Value("${n8n.exigir-assinatura:false}") boolean exigirAssinatura) {
        this.internalApiKey = internalApiKey;
        this.callbackSecret = callbackSecret;
        this.exigirAssinatura = exigirAssinatura;
        if (!chaveConfigurada()) {
            log.warn("n8n.internal-api-key ausente ou com menos de {} caracteres — as rotas da automação (N8N) "
                    + "vão recusar todas as chamadas até INTERNAL_API_KEY ser configurada", TAMANHO_MINIMO_CHAVE);
        }
        if (exigirAssinatura && (callbackSecret == null || callbackSecret.isBlank())) {
            log.warn("n8n.exigir-assinatura=true sem n8n.callback-secret — todos os callbacks serão recusados");
        }
    }

    public void exigirChaveInterna(String chaveRecebida) {
        if (!chaveConfigurada()) {
            throw new CredenciaisInvalidasException("Integração com a automação não configurada");
        }
        if (!iguais(internalApiKey, chaveRecebida)) {
            throw new CredenciaisInvalidasException("Chave interna inválida");
        }
    }

    public void exigirAssinatura(String corpoBruto, String assinaturaRecebida) {
        if (callbackSecret == null || callbackSecret.isBlank()) {
            if (exigirAssinatura) {
                throw new CredenciaisInvalidasException("Assinatura do callback obrigatória, mas o segredo não está configurado");
            }
            log.warn("n8n.callback-secret não configurado — assinatura do callback não está sendo verificada");
            return;
        }
        if (assinaturaRecebida == null || !assinaturaRecebida.startsWith(PREFIXO_ASSINATURA)) {
            throw new CredenciaisInvalidasException("Assinatura do callback ausente ou mal formada");
        }
        String esperada = hmacSha256(corpoBruto);
        if (!iguais(esperada, assinaturaRecebida.substring(PREFIXO_ASSINATURA.length()))) {
            throw new CredenciaisInvalidasException("Assinatura do callback não confere");
        }
    }

    private boolean chaveConfigurada() {
        return internalApiKey != null && internalApiKey.trim().length() >= TAMANHO_MINIMO_CHAVE;
    }

    private String hmacSha256(String corpo) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(callbackSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(corpo.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível calcular a assinatura do callback", e);
        }
    }

    /** Comparação de tempo constante — evita vazar o segredo por diferença de latência. */
    private static boolean iguais(String esperado, String recebido) {
        if (recebido == null) return false;
        return MessageDigest.isEqual(
                esperado.getBytes(StandardCharsets.UTF_8),
                recebido.getBytes(StandardCharsets.UTF_8));
    }
}
