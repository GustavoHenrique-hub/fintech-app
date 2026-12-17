# Contrato de Integração: Notificações Push (FCM) e E-mail via Firebase

Este documento define o contrato pronto implementado no backend para que **qualquer regra de negócio** (em especial a **rotina da meia-noite de débito automático das caixinhas/metas** em desenvolvimento no Claude Code) dispare notificações **Push (FCM)** e **E-mail (Firebase)** sem acoplamento.

---

## Como chamar na regra de negócio (forma recomendada)

Injete a porta de domínio **`DisparadorNotificacaoPort`** no seu UseCase / Job da meia-noite:

```java
import com.enterprise.gustadev.fintech_app.domain.notificacao.port.DisparadorNotificacaoPort;
```

Ao efetuar o débito automático da caixinha, chame:

```java
disparadorNotificacao.notificarUsuario(
    usuarioId,
    usuarioCode, // opcional: se null, o serviço resolve pelo usuarioId
    "CAIXINHA_DEBITO_AUTOMATICO",
    "Débito automático da caixinha realizado",
    "O valor programado para a caixinha '" + nomeCaixinha + "' foi reservado automaticamente.",
    Map.of("route", "/metas", "caixinhaId", String.valueOf(caixinhaId))
);
```

### O que acontece automaticamente ao chamar `notificarUsuario(...)`:
1. Grava um registro `Notificacao` com `canal = CanalNotificacao.push` e envia imediatamente via **Firebase Cloud Messaging (FCM)** para todos os dispositivos ativos do usuário (`dispositivos_usuario`), limpando tokens inválidos (`UNREGISTERED`).
2. Grava um registro `Notificacao` com `canal = CanalNotificacao.email` e enfileira o e-mail formatado em HTML na coleção **`mail`** do Cloud Firestore (formato padrão da extensão oficial **Trigger Email from Firestore**).
3. Marca `enviada = true` e `enviadaEm` em caso de sucesso, ou registra `erro` e `tentativas` (até 3 tentativas) em caso de falha.

---

## Alternativa desacoplada (Outbox automático)

Caso a regra de negócio prefira apenas salvar uma `Notificacao` via `CriarNotificacaoUseCase` ou `NotificacaoRepositoryPort.salvar(...)` com `CanalNotificacao.push` ou `CanalNotificacao.email` (`enviada = false`), o agendador **`OutboxNotificacoesScheduler`** (`@Scheduled` a cada 30 segundos em `NotificacaoFirebaseConfig.java`) consome a fila automaticamente e realiza o mesmo disparo via Firebase.

> **Nota de agendamento:** `@EnableScheduling` já está habilitado em `NotificacaoFirebaseConfig.java` — a rotina `@Scheduled(cron = "0 0 0 * * *", zone = "America/Sao_Paulo")` das caixinhas já será executada automaticamente pelo Spring sem precisar editar `FintechAppApplication.java`.

---

## Endpoints de dispositivos (para o futuro app mobile)

- `POST /dispositivos` — `{ "fcmToken": "...", "plataforma": "ANDROID" | "IOS" | "WEB" }`
- `GET /dispositivos` — lista os dispositivos ativos do usuário autenticado
- `DELETE /dispositivos?token=<fcmToken>` — desvincula o aparelho no logout

---

## Ativação do envio real de e-mails no Firebase Console

Os e-mails já são gravados automaticamente na coleção **`mail`** do Cloud Firestore (`finsight-fintech-test` / `finsight-fintech-prod`) com o schema `{ to, message: { subject, text, html } }`.
Para que o Firebase entregue os e-mails na caixa de entrada do usuário, instale no projeto Firebase a extensão oficial:
- **Trigger Email from Firestore** (`firebase/firestore-send-email`), apontando para a coleção `mail` e informando sua URI SMTP (ex.: Gmail App Password, Brevo ou Resend).
