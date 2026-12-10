package com.enterprise.gustadev.fintech_app.domain.auth;

import com.enterprise.gustadev.fintech_app.domain.auth.model.PoliticaSenha;
import com.enterprise.gustadev.fintech_app.domain.usuario.exception.UsuarioInvalidoException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PoliticaSenhaTest {

    @Test
    void deveAceitarSenhaDentroDaPolitica() {
        assertThatCode(() -> PoliticaSenha.validar("Abcdef12")).doesNotThrowAnyException();
    }

    @Test
    void deveRecusarSenhaCurta() {
        assertThatThrownBy(() -> PoliticaSenha.validar("Ab1234"))
                .isInstanceOf(UsuarioInvalidoException.class)
                .hasMessageContaining("8");
    }

    @Test
    void deveRecusarSenhaVazia() {
        assertThatThrownBy(() -> PoliticaSenha.validar("   ")).isInstanceOf(UsuarioInvalidoException.class);
        assertThatThrownBy(() -> PoliticaSenha.validar(null)).isInstanceOf(UsuarioInvalidoException.class);
    }

    @Test
    void deveRecusarSenhaAcimaDe72BytesDoBcrypt() {
        assertThatThrownBy(() -> PoliticaSenha.validar("a".repeat(73)))
                .isInstanceOf(UsuarioInvalidoException.class)
                .hasMessageContaining("72");
        // 30 caracteres acentuados = 60 bytes em UTF-8: ok; 40 = 80 bytes: recusa.
        assertThatCode(() -> PoliticaSenha.validar("é".repeat(30))).doesNotThrowAnyException();
        assertThatThrownBy(() -> PoliticaSenha.validar("é".repeat(40))).isInstanceOf(UsuarioInvalidoException.class);
    }
}
