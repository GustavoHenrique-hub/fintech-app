package com.enterprise.gustadev.fintech_app.domain.notificacao.model;

import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;

/**
 * Representa um dispositivo (Android, iOS ou Web) registrado por um usuário
 * para receber notificações push via Firebase Cloud Messaging (FCM).
 */
@Getter
@Setter
public class DispositivoUsuario {

    private Long id;
    private Long usuarioId;
    private String fcmToken;
    private String plataforma; // ANDROID | IOS | WEB
    private boolean ativo;
    private OffsetDateTime atualizadoEm;

    public DispositivoUsuario(Long id, Long usuarioId, String fcmToken, String plataforma,
                              boolean ativo, OffsetDateTime atualizadoEm) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.fcmToken = fcmToken;
        this.plataforma = plataforma;
        this.ativo = ativo;
        this.atualizadoEm = atualizadoEm;
    }

    public DispositivoUsuario(Long usuarioId, String fcmToken, String plataforma) {
        this(null, usuarioId, fcmToken, plataforma, true, OffsetDateTime.now());
    }
}
