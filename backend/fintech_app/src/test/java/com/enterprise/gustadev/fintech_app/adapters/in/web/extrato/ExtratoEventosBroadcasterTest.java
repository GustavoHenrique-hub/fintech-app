package com.enterprise.gustadev.fintech_app.adapters.in.web.extrato;

import com.enterprise.gustadev.fintech_app.adapters.in.web.extrato.dto.ExtratoResponseDTO;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class ExtratoEventosBroadcasterTest {

    @Test
    void conectaPublicaEEncerraConexoesPorUsuario() {
        ExtratoEventosBroadcaster broadcaster = new ExtratoEventosBroadcaster(false);

        SseEmitter emitterU1 = broadcaster.conectar(1L);
        SseEmitter emitterU2 = broadcaster.conectar(2L);

        assertThat(emitterU1).isNotNull();
        assertThat(emitterU2).isNotNull();
        assertThat(broadcaster.totalConexoes(1L)).isEqualTo(1);
        assertThat(broadcaster.totalConexoes(2L)).isEqualTo(1);

        ExtratoResponseDTO dto = new ExtratoResponseDTO(
                10L, "EXT010", 1L, 5L, null, "fatura.pdf", "Nubank",
                null, null, "extraindo", 0, 0, 0, "N", OffsetDateTime.now(), null
        );
        broadcaster.publicarAtualizacao(dto, "telegram");
        broadcaster.publicarRemocao(dto);

        broadcaster.encerrar();
        assertThat(broadcaster.totalConexoes(1L)).isZero();
        assertThat(broadcaster.totalConexoes(2L)).isZero();
    }
}
