package com.enterprise.gustadev.fintech_app.adapters.in.web.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void erroInesperado_naoVazaDetalhesInternos() {
        ResponseEntity<Map<String, String>> resposta = handler.handleInesperada(
                new IllegalStateException("org.postgresql.util.PSQLException: relation \"usuarios\" senha=segredo"));

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(resposta.getBody().toString())
                .doesNotContain("PSQLException")
                .doesNotContain("senha")
                .doesNotContain("usuarios");
    }

    @Test
    void argumentoInvalido_naoEcoaAMensagemInterna() {
        ResponseEntity<Map<String, String>> resposta = handler.handleArgumentoInvalido(
                new IllegalArgumentException("No enum constant com.enterprise.X.Y"));

        assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(resposta.getBody().toString()).doesNotContain("com.enterprise");
    }
}
