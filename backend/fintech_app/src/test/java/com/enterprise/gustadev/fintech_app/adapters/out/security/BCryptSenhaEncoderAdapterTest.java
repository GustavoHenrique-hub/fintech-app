package com.enterprise.gustadev.fintech_app.adapters.out.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BCryptSenhaEncoderAdapterTest {

    private final BCryptSenhaEncoderAdapter encoder = new BCryptSenhaEncoderAdapter();

    @Test
    void encode_deveGerarHashBcryptENuncaATextoPuro() {
        String hash = encoder.encode("SenhaForte123!");

        assertThat(hash).isNotEqualTo("SenhaForte123!");
        assertThat(hash).startsWith("$2");
        assertThat(hash).contains("$" + BCryptSenhaEncoderAdapter.CUSTO + "$");
        assertThat(encoder.matches("SenhaForte123!", hash)).isTrue();
        assertThat(encoder.matches("senhaErrada", hash)).isFalse();
    }

    @Test
    void encode_deveUsarSaltDiferenteACadaChamada() {
        assertThat(encoder.encode("mesmaSenha1")).isNotEqualTo(encoder.encode("mesmaSenha1"));
    }

    @Test
    void senhaLegadaEmTextoPuro_aindaAutentica_masExigeRehash() {
        String legado = "senhaAntiga1";

        assertThat(encoder.matches("senhaAntiga1", legado)).isTrue();
        assertThat(encoder.matches("outraSenha", legado)).isFalse();
        assertThat(encoder.precisaRehash(legado)).isTrue();
    }

    @Test
    void hashBcryptAtual_naoPrecisaRehash() {
        assertThat(encoder.precisaRehash(encoder.encode("SenhaForte123!"))).isFalse();
    }

    @Test
    void matches_deveRecusarNulos() {
        assertThat(encoder.matches(null, encoder.encode("x12345678"))).isFalse();
        assertThat(encoder.matches("x12345678", null)).isFalse();
    }
}
