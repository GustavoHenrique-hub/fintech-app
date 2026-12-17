# Firebase no FinSight — login com Google e notificações push

Este guia responde: **o que é preciso para usar o Firebase no projeto**, pensando em
duas coisas que ele resolve bem — **login com Google** (Firebase Authentication) e
**notificações no celular** (Firebase Cloud Messaging, o FCM).

> **Resumo da recomendação:** não troque o PostgreSQL pelo Firestore. Mantenha o
> banco e o backend Spring como estão e **adicione** o Firebase só para Auth e FCM.
> É menos trabalho, não quebra o n8n nem os bots, e entrega as duas funções que você
> quer. A seção 4 explica por que a migração completa do banco não compensa.

---

## 1. Como o projeto funciona hoje (ponto de partida)

| Peça | Hoje | Onde |
|---|---|---|
| Login | e-mail + senha (BCrypt) → `POST /auth/login` devolve um token de sessão | `AuthController`, `SessaoToken` |
| Autorização | `SessaoTokenFilter` lê `Authorization: Bearer <token>` e busca a sessão no Postgres | `adapters/in/web/filter/SessaoTokenFilter.java` |
| Notificações | tabela `notificacao` com `canal` = `whatsapp` \| `telegram` \| `email`, enviadas pelo n8n | `domain/notificacao`, `CanalNotificacao` |
| Banco | PostgreSQL 16, relacional (contas, transações, extratos, snapshots, LGPD) | `infra/docker-compose.yml` |

A ideia é encaixar o Firebase **nas bordas** desse desenho, sem mexer no núcleo.

---

## 2. Login com Google (Firebase Authentication)

### Como fica o fluxo

```
App (React)                     Firebase Auth                 Backend Spring
    │  signInWithPopup(Google) ───────►│                             │
    │◄──────────── ID token (JWT) ─────│                             │
    │  POST /auth/google { idToken } ─────────────────────────────►  │
    │                                  │   verifyIdToken(idToken) ◄──│ (firebase-admin)
    │                                  │                             │ acha/cria Usuario pelo e-mail
    │◄──────────── { token de sessão, idUsuario, usuarioCode } ──────│ cria SessaoToken (igual hoje)
```

O ponto-chave: **o backend troca o token do Google por um token de sessão do próprio
FinSight**. Assim o `SessaoTokenFilter`, os bots, o n8n e todas as telas continuam
funcionando sem mudança — o Google vira só mais uma forma de entrar.

### Passo a passo

**No console do Firebase** (console.firebase.google.com)
1. Criar um projeto (pode ligar ao mesmo projeto Google Cloud do Gemini).
2. *Authentication → Sign-in method →* ativar **Google**.
3. *Authentication → Settings → Authorized domains:* incluir `localhost` e o domínio
   onde o front vai rodar.
4. *Configurações do projeto → Seus apps →* adicionar um **app Web** e copiar o
   objeto `firebaseConfig`.
5. *Configurações do projeto → Contas de serviço →* gerar uma **chave privada**
   (arquivo JSON) para o backend. **Esse arquivo é segredo: nunca vai para o Git.**

**No frontend**

```powershell
npm install firebase
```

`.env` (os valores do `firebaseConfig` não são secretos, mas ficam fora do código):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-projeto
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...   # usado no push (seção 3)
```

`src/lib/firebase.ts`:

```ts
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

export const firebaseApp = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(firebaseApp);

/** Abre o login do Google e devolve o ID token para o backend validar. */
export async function entrarComGoogle(): Promise<string> {
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  return user.getIdToken();
}
```

> No celular, `signInWithPopup` pode ser bloqueado por alguns navegadores; nesse caso
> use `signInWithRedirect` + `getRedirectResult` no carregamento da página.

Serviço novo em `src/services/auth/` (mesmo padrão dos outros):

```ts
export function loginGoogle(idToken: string): Promise<LoginResponse> {
  return apiUnwrap<LoginResponse>(api.post("/auth/google", { idToken }));
}
```

Na `LoginPage`, um botão "Continuar com Google" chama `entrarComGoogle()` →
`authService.loginGoogle(idToken)` → `saveSession(data)` — exatamente o que o login
por senha já faz depois do `POST /auth/login`.

**No backend**

`pom.xml`:

```xml
<dependency>
  <groupId>com.google.firebase</groupId>
  <artifactId>firebase-admin</artifactId>
  <version>9.x.x</version> <!-- use a versão estável mais recente -->
</dependency>
```

Inicialização (lê o JSON da conta de serviço pela variável de ambiente padrão do Google):

```java
@Configuration
public class FirebaseConfig {
    @Bean
    FirebaseApp firebaseApp() throws IOException {
        // GOOGLE_APPLICATION_CREDENTIALS=/run/secrets/firebase-sa.json
        return FirebaseApp.initializeApp(FirebaseOptions.builder()
                .setCredentials(GoogleCredentials.getApplicationDefault())
                .build());
    }
}
```

Endpoint novo no `AuthController`:

```java
@PostMapping("/google")
public ResponseEntity<LoginResponseDTO> loginGoogle(@RequestBody @Valid LoginGoogleRequestDTO dto)
        throws FirebaseAuthException {
    FirebaseToken token = FirebaseAuth.getInstance().verifyIdToken(dto.idToken());
    if (!Boolean.TRUE.equals(token.isEmailVerified())) throw new ...;   // só e-mail verificado
    // caso de uso: busca Usuario por e-mail; se não existir, cria com nome/e-mail do Google
    // e marca que o cadastro está incompleto (falta CPF). Depois cria o SessaoToken como hoje.
    return ResponseEntity.ok(loginGoogleUseCase.executar(token.getEmail(), token.getName(), token.getUid()));
}
```

E liberar a rota no filtro (`SessaoTokenFilter.shouldNotFilter`):

```java
return path.startsWith("/auth/login") || path.startsWith("/auth/google") || ...
```

**No banco** (migração SQL):

```sql
ALTER TABLE usuario ADD COLUMN firebase_uid VARCHAR(128) UNIQUE;
ALTER TABLE usuario ALTER COLUMN senha_hash DROP NOT NULL;  -- quem entra só com Google não tem senha
```

### Pontos de atenção

- **CPF obrigatório:** o Google não fornece CPF. Quem entrar pela primeira vez com
  Google precisa de uma tela "Complete seu cadastro" (CPF + data de nascimento + aceite
  LGPD) antes de usar o app. O passo 1 do `CadastroPage` já tem esses campos.
- **Mesma pessoa, dois métodos:** se o e-mail do Google já existe com senha, vincule o
  `firebase_uid` ao usuário existente (só com `email_verified = true`).
- **Recuperar senha de graça:** com o Firebase Auth, a tela "Esqueci a senha" (hoje uma
  demonstração, sem backend) vira `sendPasswordResetEmail(auth, email)` — mas isso só
  vale se as senhas também migrarem para o Firebase. Se as senhas continuarem no
  Postgres, o reset precisa de um endpoint próprio no Spring.

---

## 3. Notificações push (Firebase Cloud Messaging)

Hoje o app avisa por WhatsApp/Telegram/e-mail via n8n. O FCM acrescenta **notificação
no próprio celular/navegador**, por exemplo "Seu extrato foi lido: 12 lançamentos
para revisar".

### Como fica o fluxo

```
App ── pede permissão ──► navegador
App ── getToken(vapidKey) ──► FCM ──► token do aparelho
App ── POST /usuarios/me/dispositivos { token } ──► Backend (guarda no Postgres)

Evento (extrato processado, gasto acima do limite...)
Backend ── cria Notificacao(canal = push) ── FirebaseMessaging.send(...) ──► FCM ──► celular
```

### Passo a passo

**Console do Firebase:** *Configurações do projeto → Cloud Messaging → Web Push
certificates →* gerar o par de chaves (**VAPID**) e copiar a chave pública para
`VITE_FIREBASE_VAPID_KEY`.

**Frontend**

1. Service worker em `public/firebase-messaging-sw.js` (precisa estar na raiz do site):

   ```js
   importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
   importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");
   firebase.initializeApp({ /* mesmo firebaseConfig (valores públicos) */ });
   firebase.messaging().onBackgroundMessage(({ notification }) => {
     self.registration.showNotification(notification.title, { body: notification.body, icon: "/icon-192.png" });
   });
   ```

2. Registrar o aparelho (chamar **depois de um gesto do usuário**, por exemplo ao
   ligar "Notificações no celular" no Perfil — hoje marcado como "Em breve"):

   ```ts
   import { getMessaging, getToken, onMessage } from "firebase/messaging";

   export async function ativarPush(): Promise<string | null> {
     if ((await Notification.requestPermission()) !== "granted") return null;
     const token = await getToken(getMessaging(firebaseApp), {
       vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
     });
     await api.post("/usuarios/me/dispositivos", { token, plataforma: "web" });
     return token;
   }

   // Com o app aberto, a mensagem chega aqui (e pode virar um toast).
   onMessage(getMessaging(firebaseApp), ({ notification }) => toast.info({ title: notification?.title ?? "" }));
   ```

3. O **sino da TopBar** pode passar a mostrar `GET /notificacoes/usuario/{id}` com um
   contador de não lidas (o endpoint já existe; falta o campo `lida`).

**Backend**

```sql
CREATE TABLE dispositivo_push (
  id          BIGSERIAL PRIMARY KEY,
  usuario_id  BIGINT NOT NULL REFERENCES usuario(id),
  token       VARCHAR(512) NOT NULL UNIQUE,
  plataforma  VARCHAR(20) NOT NULL,           -- web | android | ios
  ativo       BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE notificacao ADD COLUMN lida BOOLEAN NOT NULL DEFAULT FALSE;
```

- `CanalNotificacao`: acrescentar `push`.
- Um adaptador de saída (porta `EnviarPushPort`) usando o Admin SDK:

  ```java
  Message msg = Message.builder()
      .setToken(dispositivo.getToken())
      .setNotification(Notification.builder().setTitle(n.getTitulo()).setBody(n.getMensagem()).build())
      .putData("tipo", n.getTipo())
      .build();
  FirebaseMessaging.getInstance().send(msg);
  ```

  Se o FCM responder `UNREGISTERED`/`INVALID_ARGUMENT`, marque o dispositivo como
  `ativo = false`. Grave `enviada`, `enviadaEm`, `erro` e `tentativas` na
  `Notificacao` — os campos já existem.

- Gatilhos naturais: callback do n8n quando o extrato termina (`/extratos/{id}/callback`),
  revisão pendente há mais de X dias, fechamento do mês (`snapshot`).

### Pontos de atenção

- **iPhone:** push na web só funciona no iOS 16.4+ **com o app instalado na tela de
  início** (PWA). Para isso o front precisa de um `manifest.webmanifest` e ícones —
  hoje não existe. No Android/Chrome e no desktop funciona direto no navegador.
- **HTTPS obrigatório** (exceto `localhost`).
- O token do aparelho muda de tempos em tempos: chame `getToken` a cada abertura e
  atualize no backend se mudou.

---

## 4. E migrar o banco inteiro para o Firebase (Firestore)?

Dá, mas **não recomendo** para este projeto:

| Critério | PostgreSQL (hoje) | Firestore |
|---|---|---|
| Modelo | relacional: conta → transação → categoria → extrato, com FKs | documentos; relações viram cópias ou várias leituras |
| Somas e relatórios (resumo do período, snapshots, gastos por categoria) | `SUM ... GROUP BY` no banco | não tem `GROUP BY`; agregação limitada (`count/sum/avg`) ou soma no app/Cloud Functions |
| Transações ACID (estorno mexe em saldo + transação + histórico) | nativo | existe, mas limitado e mais caro em leituras |
| Backend Spring + arquitetura hexagonal | já pronto | os adaptadores de persistência teriam de ser reescritos |
| n8n, bots, Docker local | funcionam | precisam de credenciais e SDK novos |
| Custo | fixo (o container) | por leitura/escrita; telas de análise leem muito |
| Trabalho acadêmico (FIAP pede SQL/DAO) | atende | perde essa parte |

**Quando faria sentido:** se o objetivo fosse eliminar o backend próprio e ter
sincronização em tempo real entre aparelhos. Não é o caso — o FinSight já tem regras de
negócio fortes no Spring (revisão, estorno, saldo, LGPD) que ficam melhor lá.

**Meio-termo possível:** usar o Firestore só para dados de "tempo real" pequenos (ex.: o
status do extrato enquanto o n8n processa, em vez do polling de 4 s do modal de revisão).
É opcional.

---

## 5. Checklist

- [ ] Projeto no console do Firebase + app Web registrado
- [ ] Provedor Google ativado e domínios autorizados
- [ ] Chave da conta de serviço guardada fora do Git (`GOOGLE_APPLICATION_CREDENTIALS`)
- [ ] `firebase-admin` no `pom.xml` + `FirebaseConfig`
- [ ] `POST /auth/google` + rota liberada no `SessaoTokenFilter`
- [ ] Migração: `usuario.firebase_uid`, senha opcional
- [ ] Tela "Complete seu cadastro" (CPF, nascimento, LGPD) para quem vem do Google
- [ ] Botão "Continuar com Google" na `LoginPage`
- [ ] Chave VAPID + `public/firebase-messaging-sw.js`
- [ ] Tabela `dispositivo_push` + `POST /usuarios/me/dispositivos`
- [ ] `CanalNotificacao.push` + adaptador de envio + coluna `notificacao.lida`
- [ ] Interruptor "Notificações no celular" no Perfil ligado ao `ativarPush()`
- [ ] (iPhone) `manifest.webmanifest` + ícones para instalar como PWA

Plano gratuito (Spark): Authentication com Google e Cloud Messaging não são cobrados
no volume de um projeto acadêmico. Confira a página de preços do Firebase antes de
publicar, porque os limites mudam.
