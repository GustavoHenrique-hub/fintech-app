# Estudo Técnico: Notificações Push Mobile com Firebase Cloud Messaging (FCM)

Este documento descreve a arquitetura recomendada para enviar **notificações push nativas** (Android e iOS) no **FinTech App (FinSight)** utilizando o próprio **Firebase (FCM — Firebase Cloud Messaging)**, aproveitando o `firebase-admin` SDK já instalado no backend Java/Spring Boot e a entidade de domínio `Notificacao` existente.

---

## 1. Por que usar Firebase Cloud Messaging (FCM)?

- **Custo zero:** o FCM é gratuito e sem limite de volume de mensagens para Android, iOS e Web Push.
- **Unificação de infraestrutura:** usa o mesmo projeto Firebase e a mesma credencial (`serviceAccountKey.json`) já configurada no `FirebaseConfig.java` para o Cloud Firestore.
- **API HTTP v1 moderna:** o `firebase-admin` SDK (v9.4.3, já presente no `pom.xml`) comunica-se diretamente com a API HTTP v1 via OAuth2, com suporte a envio individual, em lote (`sendEachForMulticast`, até 500 tokens por chamada) e por tópicos.
- **Multiplataforma:** funciona de forma transparente com **React Native (Expo / `@react-native-firebase/messaging`)**, **Flutter (`firebase_messaging`)**, **Android nativo (Kotlin)** e **iOS nativo (Swift + APNs)**.

---

## 2. Arquitetura ponta a ponta no FinTech App

```mermaid
sequenceDiagram
    participant Mobile as App Mobile (Android/iOS)
    participant API as Backend Spring Boot
    participant FS as Cloud Firestore
    participant FCM as Firebase Cloud Messaging

    Note over Mobile,FS: 1. Registro do dispositivo após login
    Mobile->>FCM: Solicita permissão + getToken()
    FCM-->>Mobile: fcmToken (único por instalação)
    Mobile->>API: POST /dispositivos { fcmToken, plataforma, modelo }
    API->>FS: Salva em dispositivos_usuario/{tokenHash}

    Note over API,Mobile: 2. Disparo de evento financeiro
    API->>FS: Salva Notificacao (canal=PUSH, enviada=false)
    API->>FS: Busca fcmTokens ativos do usuarioId
    API->>FCM: FirebaseMessaging.sendEachForMulticast(tokens, payload)
    FCM-->>Mobile: Push notification (Notification + Data)
    FCM-->>API: BatchResponse (sucessos e tokens inválidos)
    API->>FS: Marca Notificacao enviada=true e remove tokens UNREGISTERED
```

---

## 3. Modelagem de dados no Cloud Firestore

### Coleção `dispositivos_usuario`
Um usuário pode usar o app em mais de um aparelho (ex.: celular Android + iPad). Por isso, os tokens ficam em uma coleção própria (e não como campo único no documento `usuarios`):

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `Long` | ID sequencial |
| `usuarioId` | `Long` | Dono do dispositivo (extraído do `SessaoToken`) |
| `fcmToken` | `String` | Token de registro retornado pelo SDK do Firebase no aparelho |
| `plataforma` | `String` | `ANDROID` \| `IOS` \| `WEB` |
| `ativo` | `Boolean` | `true` enquanto o usuário estiver logado nesse aparelho |
| `atualizadoEm` | `ISO-8601` | Último refresh do token |

### Integração com a entidade `Notificacao` já existente
A entidade [`Notificacao.java`](../backend/fintech_app/src/main/java/com/enterprise/gustadev/fintech_app/domain/notificacao/model/Notificacao.java) já possui:
- `canal` (`CanalNotificacao` — incluir/usar `PUSH`),
- `tipo`, `titulo`, `mensagem`,
- `enviada`, `enviadaEm`, `erro`, `tentativas`.

Isso permite auditar todo envio, reprocessar falhas temporárias (`listarNaoEnviadas()`) e exibir o histórico dentro do app (central de notificações).

---

## 4. Eventos financeiros ideais para notificar o usuário

| Evento no FinTech App | Gatilho no Backend | Deep Link (`data.route`) |
|---|---|---|
| **Extrato processado pela IA** | Callback do n8n (`POST /extratos/{id}/callback`) | `/extratos/{extratoId}` |
| **Lançamentos aguardando revisão** | Quando `lancamentosPendentes > 0` após importação | `/extratos/{extratoId}/revisar` |
| **Alerta crítico da Análise IA** | Quando `AnaliseFinanceiraIA` detectar alerta `severidade=ALTA` (ex.: gastos acima das receitas) | `/analises` |
| **Lembrete de revisão / fechamento mensal** | Job agendado (`@Scheduled`) no fim do mês | `/analises` |
| **Segurança da conta** | Novo login ou alteração de senha | `/perfil/seguranca` |

---

## 5. Boas práticas de segurança e LGPD (obrigatório em FinTech)

> **Atenção:** notificações push aparecem na **tela bloqueada** do celular e trafegam pelos servidores da Apple (APNs) e Google (FCM).

1. **Nunca envie valores sensíveis na notificação por padrão:**
   - Evite: `"Seu gasto no Nubank foi de R$ 4.320,00 e seu saldo é R$ 120,00"`.
   - Prefira: `"Seu extrato foi processado — 3 lançamentos aguardam sua revisão."` ou `"A IA identificou um ponto de atenção nos seus gastos deste mês."`
2. **Opt-in configurável:** respeite a preferência do usuário (ex.: `ConsentimentoLgpd` / preferências de notificação no perfil) antes de disparar push.
3. **Limpeza automática de tokens:** quando o FCM retornar `MessagingErrorCode.UNREGISTERED` ou `INVALID_ARGUMENT` (usuário desinstalou o app ou revogou permissão), desative/remova imediatamente o token de `dispositivos_usuario`.
4. **Logout limpa o vínculo:** ao chamar `DELETE /auth/logout`, o app mobile deve enviar o `fcmToken` atual para desvincular o dispositivo daquele usuário (evitando que outro usuário no mesmo celular receba alertas da conta anterior).

---

## 6. Implementação no Backend Java (resumo técnico)

Como o `firebase-admin` já está no `pom.xml`, basta criar:

1. **Bean `FirebaseMessaging`** em `FirebaseConfig.java`:
   ```java
   @Bean
   public FirebaseMessaging firebaseMessaging(FirebaseApp app) {
       return FirebaseMessaging.getInstance(app);
   }
   ```
2. **Porta de domínio** `EnviadorPushPort` + **Adaptador** `FcmPushAdapter`:
   ```java
   MulticastMessage message = MulticastMessage.builder()
       .setNotification(Notification.builder()
           .setTitle(notificacao.getTitulo())
           .setBody(notificacao.getMensagem())
           .build())
       .putData("tipo", notificacao.getTipo())
       .putData("route", rotaDeepLink)
       .setAndroidConfig(AndroidConfig.builder()
           .setPriority(AndroidConfig.Priority.HIGH)
           .setNotification(AndroidNotification.builder()
               .setChannelId("finsight_alertas")
               .build())
           .build())
       .setApnsConfig(ApnsConfig.builder()
           .setAps(Aps.builder().setSound("default").build())
           .build())
       .addAllTokens(tokensAtivos)
       .build();

   BatchResponse response = firebaseMessaging.sendEachForMulticast(message);
   ```
3. **Endpoints REST para o App Mobile:**
   - `POST /dispositivos` — registra/atualiza o `fcmToken` do usuário autenticado.
   - `DELETE /dispositivos/{token}` — remove o token no logout.

---

## 7. Guia para a futura aplicação Mobile

### Opção A — React Native (recomendado pela sinergia com o frontend React/TypeScript atual)
- **Biblioteca:** `@react-native-firebase/app` + `@react-native-firebase/messaging` (ou `expo-notifications` integrado ao FCM em projetos Expo EAS).
- **Android:**
  1. Cadastrar o `applicationId` no Firebase Console e baixar `google-services.json` em `android/app/`.
  2. Criar um **Notification Channel** (`finsight_alertas`) no startup do app (obrigatório no Android 8+).
  3. Pedir permissão `POST_NOTIFICATIONS` em runtime no Android 13+.
- **iOS:**
  1. Cadastrar o `Bundle ID` no Firebase Console e baixar `GoogleService-Info.plist`.
  2. No Apple Developer Portal, gerar uma chave **APNs (.p8)** e fazer upload dela em *Firebase Console → Project Settings → Cloud Messaging → Apple app configuration*.
  3. Ativar as capabilities **Push Notifications** e **Background Modes → Remote notifications** no Xcode.
- **Ciclo de vida no app:**
  - `messaging().requestPermission()` → pede autorização ao usuário.
  - `messaging().getToken()` → envia para `POST /dispositivos`.
  - `messaging().onTokenRefresh(token => ...)` → reenvia automaticamente quando o Firebase rotacionar o token.
  - `messaging().onMessage(...)` → exibe toast/banner quando o app está aberto (foreground).
  - `messaging().setBackgroundMessageHandler(...)` → trata mensagens em background/fechado.
  - `messaging().onNotificationOpenedApp(...)` + `getInitialNotification()` → lê `remoteMessage.data.route` e navega direto para a tela correspondente.

### Opção B — Flutter
- **Biblioteca:** `firebase_core` + `firebase_messaging` + `flutter_local_notifications` (para exibir banner em foreground).
- Usa `flutterfire configure` para gerar automaticamente `firebase_options.dart`, `google-services.json` e `GoogleService-Info.plist`.
- Mesmo fluxo de registro (`FirebaseMessaging.instance.getToken()`, `onTokenRefresh`) e mesmo contrato REST (`POST /dispositivos`) no backend.

---

## 8. Roteiro de implantação quando o Mobile iniciar

1. Criar o projeto no **Firebase Console** (ou reutilizar o mesmo projeto do Cloud Firestore).
2. Baixar `serviceAccountKey.json` → salvar em `infra/firebase/serviceAccountKey.json`.
3. Adicionar o endpoint `POST /dispositivos` e o `FcmPushAdapter` no backend Spring Boot (reaproveitando `Notificacao` + `FirebaseConfig`).
4. Registrar o app Android (`google-services.json`) e iOS (`GoogleService-Info.plist` + chave APNs `.p8`) no mesmo projeto Firebase.
5. Testar envios diretamente pela aba **Messaging → Send test message** do Firebase Console usando o `fcmToken` gerado no emulador/aparelho físico.
