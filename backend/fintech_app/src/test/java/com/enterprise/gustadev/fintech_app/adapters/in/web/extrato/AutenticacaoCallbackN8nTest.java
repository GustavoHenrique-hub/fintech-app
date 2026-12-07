package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import com.enterprise.gustadev.fintech_app.domain.auth.exception.CredenciaisInvalidasException;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AutenticacaoCallbackN8nTest {

    private static final String CHAVE = "chave-interna-de-teste-com-32-caracteres";
    private static final String SEGREDO = "segredo-hmac-de-teste";

    @Test
    void semChaveConfigurada_deveRecusarTudo_failClosed() {
        AutenticacaoCallbackN8n auth = new AutenticacaoCallbackN8n("", "", false);

        assertThatThrownBy(() -> auth.exigirChaveInterna("qualquer"))
                .isInstanceOf(CredenciaisInvalidasException.class);
        assertThatThrownBy(() -> auth.exigirChaveInterna(null))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void chaveCurtaDemais_eTratadaComoNaoConfigurada() {
        AutenticacaoCallbackN8n auth = new AutenticacaoCallbackN8n("curta", "", false);

        assertThatThrownBy(() -> auth.exigirChaveInterna("curta"))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void chaveCorreta_passa_eErrada_falha() {
        AutenticacaoCallbackN8n auth = new AutenticacaoCallbackN8n(CHAVE, "", false);

        assertThatCode(() -> auth.exigirChaveInterna(CHAVE)).doesNotThrowAnyException();
        assertThatThrownBy(() -> auth.exigirChaveInterna(CHAVE + "x"))
                .isInstanceOf(CredenciaisInvalidasException.class);
        assertThatThrownBy(() -> auth.exigirChaveInterna(null))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void assinaturaObrigatoria_semSegredo_recusa() {
        AutenticacaoCallbackN8n auth = new AutenticacaoCallbackN8n(CHAVE, "", true);

        assertThatThrownBy(() -> auth.exigirAssinatura("{}", "sha256=abc"))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    @Test
    void assinaturaHmacValida_passa_eAdulterada_falha() throws Exception {
        AutenticacaoCallbackN8n auth = new AutenticacaoCallbackN8n(CHAVE, SEGREDO, true);
        String corpo = "{\"status\":\"ok\"}";

        assertThatCode(() -> auth.exigirAssinatura(corpo, "sha256=" + hmac(corpo))).doesNotThrowAnyException();
        assertThatThrownBy(() -> auth.exigirAssinatura(corpo + " ", "sha256=" + hmac(corpo)))
                .isInstanceOf(CredenciaisInvalidasException.class);
        assertThatThrownBy(() -> auth.exigirAssinatura(corpo, null))
                .isInstanceOf(CredenciaisInvalidasException.class);
    }

    private static String hmac(String corpo) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SEGREDO.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(corpo.getBytes(StandardCharsets.UTF_8)));
    }
}
