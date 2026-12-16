# Bots de Telegram e WhatsApp × N8N: diagnóstico e configuração

Guia para pôr os dois bots de extrato no ar. O usuário manda o PDF ou a foto do
extrato no Telegram ou no WhatsApp e as transações aparecem no app para revisão.

Leia junto com [`n8n-extratos.md`](n8n-extratos.md), que explica o caminho do
arquivo dentro do backend, e com [`docker-local.md`](docker-local.md), que explica
como subir a stack.

---

## 0. Estado em 05/12/2026

- Nenhum webhook do n8n local está ativo: `/webhook/extratos/processar`,
  `/webhook/<webhookId do nó Telegram Trigger>/webhook` e `/webhook/extratos/whatsapp`
  respondem 404. Isso inclui o 02 (upload pelo app), que estava ativo em 03/12.
  Abra `http://localhost:5678`, confira se os workflows 01–04 estão importados e
  ative-os.
- `TELEGRAM_BOT_USERNAME` e `N8N_WEBHOOK_PUBLIC_URL` estão vazios em `infra/.env`.
- A Evolution API (WhatsApp) não está rodando. Ela só sobe com `--profile whatsapp`.

## 1. Diagnóstico (03/12/2026)

### Onde a automação roda

| Lugar | Estado |
|---|---|
| n8n Cloud `gustautomation.app.n8n.cloud` | **Não existe mais.** A URL responde `404 - No instance here`: a instância foi apagada ou o trial expirou. Não adianta reativar nada lá. |
| n8n local (container `fintech-n8n`, `http://localhost:5678`) | **No ar.** É aqui que os bots devem rodar. O compose já libera `$env` nos nós (`N8N_BLOCK_ENV_ACCESS_IN_NODE=false`), e os workflows dependem disso. |

Webhooks registrados no n8n local no momento do diagnóstico:

| Workflow | Webhook | Estado |
|---|---|---|
| 02 · Entrada App | `POST /webhook/extratos/processar` | ✅ ativo |
| 03 · Entrada Telegram | `/webhook/<webhookId do nó Telegram Trigger>/webhook` | ❌ inativo |
| 04 · Entrada WhatsApp | `POST /webhook/extratos/whatsapp` | ❌ inativo |

> **Por que não dá para voltar ao n8n Cloud sem retrabalho:** no Cloud o acesso a
> `$env` é bloqueado e não existe variável de ambiente. Todos os workflows leem
> `$env.FINTECH_API_URL`, `$env.INTERNAL_API_KEY` etc. No Cloud seria preciso
> trocar cada `$env.X` por `$vars.X` (o recurso Variables, só nos planos pagos) e
> expor o backend na internet. O self-hosted evita as duas coisas.

### Servidor MCP do n8n (Claude Code)

Há duas entradas `n8n` no `~/.claude.json`:

| Escopo | URL | Por que falha |
|---|---|---|
| usuário (global) | `https://gustautomation.app.n8n.cloud/mcp-server/http` | a instância Cloud não existe mais (`ENDPOINT_NOT_FOUND` / 404) |
| projeto `fintech-app` (vence a global) | `http://localhost:5678/mcp-server/http` | `ECONNREFUSED`: o n8n local estava fora do ar quando a sessão abriu. Também falta o header de autenticação. |

Como corrigir (no n8n local):

1. Abra `http://localhost:5678` → **Settings → Instance-level MCP**, ligue o acesso
   e copie a URL e o token que a tela mostra. O caminho costuma ser
   `/mcp-server/http`, mas use exatamente o que aparecer lá.
2. Em cada workflow que o Claude deve enxergar, abra **Settings do workflow** e
   ligue **"Available in MCP"**.
3. Recadastre o servidor com o token. Em um terminal na raiz do projeto:

   ```powershell
   claude mcp remove n8n -s project
   ```

   ```powershell
   claude mcp add --transport http n8n http://localhost:5678/mcp-server/http -s project --header "Authorization: Bearer <TOKEN_DO_N8N>"
   ```

4. Remova a entrada global que aponta para o Cloud morto:

   ```powershell
   claude mcp remove n8n -s user
   ```

5. Reinicie a sessão do Claude Code **com o n8n já no ar**. O MCP só conecta
   quando a sessão abre.

### O que está pronto

**Telegram (ponta a ponta no código):**
- Backend: `TelegramVinculoController` com
  - `POST /usuarios/me/telegram/codigo-vinculo`: o app gera um código de 10 min e o link `t.me/<bot>?start=<código>`
  - `POST /usuarios/telegram/vincular`: o n8n grava o `chat_id`
  - `GET /usuarios/telegram/{chatId}`: o n8n descobre quem mandou a mensagem; exige o consentimento LGPD `bot_telegram`
  - `DELETE /usuarios/me/telegram`
- Frontend: **Perfil → Integrações → Telegram** (`TelegramVinculoModal.jsx`)
  registra o consentimento e abre o deep link.
- Workflow `03-extratos-entrada-telegram.json`: tem os comandos `/start <código>`,
  `/vincular <código>`, `/meuid` e `/ajuda`, recebe o arquivo, faz o upload
  assíncrono com dedup, chama o core de IA e responde no chat.

**Core de IA** (`01-extratos-core-ia.json`): os nós de HMAC já leem
`$('⚙️ Config').first().json.callbackSecret`. A pendência "HMAC com segredo
vazio" do `n8n-self-hosted-e-stack-docker.md` está **resolvida no JSON do
repositório**. Se a cópia importada no n8n for anterior a essa correção, reimporte
o arquivo antes de preencher `N8N_CALLBACK_SECRET`.

### O que estava quebrado e foi corrigido nesta revisão

| Onde | Problema | Correção |
|---|---|---|
| `03-extratos-entrada-telegram.json`, nó **Comando?** | As regex tinham perdido as barras invertidas (`/^/(start\|vincular)(@w+)?s+S+/i`). A expressão nem compila: todo comando caía em erro e o vínculo nunca acontecia. | Reescritas sem `\` (`/^[/](start\|vincular)(@[A-Za-z0-9_]+)?[ ]+[^ ]+/i` etc.), para não quebrarem de novo se alguém colar o JSON num lugar que come barras. |
| `03-…`, nó **Vincular chat** | `split(/s+/)` partia o texto na letra "s", então o código chegava `undefined` ao backend. | `split(' ').filter(Boolean)[1]` |
| `04-extratos-entrada-whatsapp.json` | O default de `FINTECH_API_URL` era `http://backend:8080`, mas o backend escuta em **8082**. | Trocado para `8082`. O compose define a variável, então isso só pesava quando ela faltava. |
| Backend | O workflow 04 chama `GET /usuarios/whatsapp/{numero}`, que **não existia**: toda mensagem caía em "conta não vinculada". | Criados `WhatsappUsuarioController` + `BuscarUsuarioPorWhatsappUseCase` (+ teste). A rota foi liberada no `SessaoTokenFilter` e autentica por `X-Internal-Api-Key`. |

Como o número do WhatsApp é casado com o usuário:
- Compara com o **telefone do perfil** (ou com `whatsappChatId`, se preenchido).
- Ignora a máscara, o DDI `55` e o nono dígito. Contas antigas de WhatsApp no
  Brasil chegam como `551199998888`, sem o 9.
- Exige o consentimento LGPD **`bot_whatsapp`** ativo. O consentimento do Telegram não vale para o WhatsApp.
- Se dois cadastros tiverem o mesmo telefone, responde 404 em vez de adivinhar
  de quem é o extrato.

### O que ainda falta

1. ~~**WhatsApp no frontend**~~ (resolvido): **Perfil → Integrações → WhatsApp**
   (`WhatsappVinculoModal.tsx`) registra o consentimento `bot_whatsapp`. O
   telefone do perfil precisa ser o do WhatsApp.
2. **Provedor de WhatsApp:** o workflow 04 foi escrito para a **Evolution API**,
   que está no compose como serviço opcional (`--profile whatsapp`). Escolha um
   dos dois caminhos da seção 4.
3. **URL pública HTTPS para o n8n:** o Telegram só entrega webhooks em HTTPS
   público. A Meta também. A Evolution não precisa se rodar na mesma rede Docker.
   Hoje `N8N_WEBHOOK_PUBLIC_URL` não está no `infra/.env`. Veja a seção 2.
4. **Workflow core em 02/03/04:** o nó *Executar core IA* vem com
   `COLE_AQUI_O_ID_DO_WORKFLOW_CORE`. Depois de importar, aponte esse nó para o
   workflow 01. O 02 está ativo no n8n local: confira se ele também aponta para o 01.
5. **Não testado ponta a ponta:** nenhum bot real foi exercitado nesta revisão,
   porque faltam o token do bot, o túnel e o provedor de WhatsApp. O backend foi
   compilado e os testes unitários de vínculo passaram (Telegram 8, WhatsApp 7).

---

## 2. Pré-requisito comum: expor o n8n em HTTPS

O Telegram e a Meta precisam chamar o n8n de fora da sua máquina.

**Opção recomendada (grátis com domínio fixo): ngrok no Docker Compose**

1. Crie uma conta gratuita em <https://dashboard.ngrok.com>, copie seu **Authtoken** e gere seu **domínio estático gratuito** (ex.: `meu-app.ngrok-free.app`).
2. Preencha em `infra/.env`:
   ```env
   NGROK_AUTHTOKEN=<seu_authtoken>
   NGROK_DOMAIN=meu-app.ngrok-free.app
   N8N_WEBHOOK_PUBLIC_URL=https://meu-app.ngrok-free.app/
   ```
3. Suba a stack com o profile `tunnel` (dentro de `infra/`):
   ```powershell
   docker compose --profile tunnel up -d
   ```
   O painel de inspeção de requisições fica em `http://localhost:4040`. Se preferir rodar o `ngrok` fora do Docker no PowerShell:
   ```powershell
   ngrok config add-authtoken <seu_authtoken>
   ngrok http --url=meu-app.ngrok-free.app 5678
   ```

Com domínio estático você configura o `.env` **uma única vez** e a URL não muda ao reiniciar.

**Alternativa rápida (URL muda a cada execução): Cloudflare quick tunnel**

```powershell
winget install --id Cloudflare.cloudflared
```

```powershell
cloudflared tunnel --url http://localhost:5678
```

Copie a URL `https://<algo>.trycloudflare.com` que aparece no terminal.

**Opção estável:** o ngrok com o domínio estático grátis da conta
(`ngrok http --url=<seu-dominio>.ngrok-free.app 5678`), ou um *named tunnel* do
Cloudflare num domínio seu. Com URL fixa você não precisa refazer os passos
abaixo a cada reinício.

Depois:

1. Em `infra/.env`, adicione `N8N_WEBHOOK_PUBLIC_URL=https://<sua-url>/`, com a
   barra no final.
2. Recrie o container do n8n para ele ler o novo `WEBHOOK_URL`
   (`docker compose up -d n8n` dentro de `infra/`).
3. Desative e reative os workflows 03/04. É na ativação que o n8n registra o
   webhook com a URL pública.

> Com o quick tunnel, **toda vez** que o `cloudflared` reinicia a URL muda e os
> passos 1–3 precisam ser repetidos.

---

## 3. Telegram

### 3.1 Criar o bot (BotFather)

1. No Telegram, abra **@BotFather** → `/newbot`.
2. Dê um nome (ex.: `FinTech Extratos`) e um username terminado em `bot`
   (ex.: `fintechapp_extratos_bot`).
3. O BotFather devolve o **token** (`123456789:AA…`). Ele é segredo: não vai para
   o Git nem para o `.env`.
4. Opcional: `/setdescription`, `/setuserpic` e `/setcommands` com:
   ```
   vincular - Vincular sua conta do app (código gerado no app)
   meuid - Mostrar o ID deste chat
   ajuda - Como usar o bot
   ```

### 3.2 Backend: username do bot

O backend monta o link `t.me/<bot>?start=<código>` com `TELEGRAM_BOT_USERNAME`
(`application.yaml` → `telegram.bot-username`).

| Variável | Onde | Valor |
|---|---|---|
| `TELEGRAM_BOT_USERNAME` | `infra/.env` (já existe) ou variável de ambiente do backend se rodar fora do Docker | username **sem `@`**. Precisa ser o mesmo bot do token. |

### 3.3 n8n: credencial e workflow

1. `http://localhost:5678` → **Credentials → New → Telegram API** → cole o token →
   salve, por exemplo com o nome `Telegram account`.
2. **Reimporte** `automacao/n8n/03-extratos-entrada-telegram.json`: a cópia que
   está no n8n tem as regex quebradas. Faça Import from File e apague o workflow
   antigo, ou corrija o nó *Comando?* e o *Vincular chat* à mão.
3. Em **todos** os nós Telegram (o trigger e os 8 de envio), selecione a credencial
   criada. O ID que vem no JSON (`telegramFintech`) não existe na sua instância.
4. No nó **Executar core IA**, escolha o workflow `01 · Extratos Core IA` no
   lugar de `COLE_AQUI_O_ID_DO_WORKFLOW_CORE`.
5. Com o túnel no ar e `N8N_WEBHOOK_PUBLIC_URL` aplicado (seção 2), **ative** o
   workflow. O n8n chama o `setWebhook` do Telegram sozinho.

Você **não** precisa chamar `setWebhook` à mão. Para conferir:

```powershell
Invoke-RestMethod "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

O `url` deve ser `https://<sua-url>/webhook/<webhookId>/webhook`, e
`last_error_message` deve estar vazio.

> **Armadilhas**
> - Cada bot tem **um** webhook. Se outra instância do n8n (ou o botão "Test
>   step" do trigger, que usa `/webhook-test/…`) registrar outro, a última vence.
>   Depois de testar no editor, desative e reative o workflow.
> - O Telegram só baixa arquivos de até 20 MB pela Bot API.

### 3.4 Vincular uma conta (chat id)

O usuário **não** precisa descobrir o chat id:

1. No app: **Perfil → Integrações → Telegram → Gerar link**. Isso registra o
   consentimento `bot_telegram` e abre `t.me/<bot>?start=<código>`.
2. No Telegram, toque em **Iniciar**. O bot recebe `/start <código>`, chama
   `POST /usuarios/telegram/vincular` e responde "✅ Pronto".
3. Se o link não abrir: envie `/vincular <código>` ao bot. O código vale 10 min.
4. Para ver o chat id (suporte/debug), envie `/meuid`.

Depois disso, é só mandar o PDF ou a foto do extrato para o bot.

---

## 4. WhatsApp

O workflow 04 está escrito para a **Evolution API**. Há dois caminhos:

| | Evolution API (o que o workflow já usa) | WhatsApp Cloud API (Meta, oficial) |
|---|---|---|
| Custo | grátis, self-hosted | grátis para responder dentro da janela de 24 h; números reais pedem verificação do negócio |
| Conexão | QR code com um WhatsApp comum | número de teste da Meta ou número próprio |
| Risco | **não oficial** (emula o WhatsApp Web): o número pode ser banido. Use um chip de teste. | nenhum |
| Precisa de URL pública? | não, se rodar na mesma rede Docker do n8n | sim (seção 2) |
| Mudanças no workflow 04 | nenhuma | 4 nós (seção 4.2) |

### 4.1 Caminho A: Evolution API

1. **Subir a Evolution API.** Ela é o serviço `evolution` do compose, fora do
   padrão. Em `infra/`: `docker compose --profile whatsapp up -d`. A API fica em
   `http://localhost:8085` (no host) e `http://evolution:8080` (na rede Docker),
   e a apikey global é `EVOLUTION_API_KEY` do `infra/.env`.
2. **Variáveis no container do n8n** (o compose já injeta as três a partir do
   `infra/.env`):

   | Variável | Exemplo | O que é |
   |---|---|---|
   | `EVOLUTION_API_URL` | `http://evolution:8080` | URL interna da Evolution |
   | `EVOLUTION_INSTANCE` | `fintech` | nome da instância criada no passo 3 |
   | `EVOLUTION_API_KEY` | (segredo) | `apikey` global ou da instância |

3. **Criar a instância e parear:** `POST {EVOLUTION_API_URL}/instance/create`
   com `{ "instanceName": "fintech", "integration": "WHATSAPP-BAILEYS", "qrcode": true }`
   e header `apikey`. Escaneie o QR em WhatsApp → Aparelhos conectados.
4. **Apontar o webhook para o n8n:** `POST {EVOLUTION_API_URL}/webhook/set/fintech` com

   ```json
   { "webhook": { "enabled": true,
                  "url": "http://n8n:5678/webhook/extratos/whatsapp",
                  "events": ["MESSAGES_UPSERT"], "base64": false } }
   ```

5. **No n8n:** importe `04-extratos-entrada-whatsapp.json`, troque
   `COLE_AQUI_O_ID_DO_WORKFLOW_CORE` pelo workflow 01 e **ative**.

### 4.2 Caminho B: WhatsApp Cloud API (Meta)

**Na Meta**

1. Em <https://developers.facebook.com/apps> → **Criar app** → tipo **Business**,
   ligado a um portfólio do Business Manager. Adicione o produto **WhatsApp**.
2. Em **WhatsApp → API Setup** você recebe:
   - um **número de teste** e o **Phone number ID**;
   - o **WhatsApp Business Account ID**;
   - um token **temporário (24 h)**. Serve só para o primeiro teste.
   - Em **To**, cadastre até 5 números que vão conversar com o bot. No número de
     teste, só esses números funcionam.
3. **Token permanente (System User):** em <https://business.facebook.com/settings>
   → **Usuários → Usuários do sistema → Adicionar** (função Admin) →
   **Atribuir ativos**: o app e a conta do WhatsApp, com controle total →
   **Gerar token**, com validade **Nunca** e as permissões
   `whatsapp_business_messaging` e `whatsapp_business_management`.
   Guarde o token só na credencial do n8n.
4. **Webhook:** no app, **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:** a URL que o nó *WhatsApp Trigger* do n8n mostra
     (`https://<sua-url>/webhook/<id>/webhook`);
   - **Verify token:** qualquer string sua. O nó *WhatsApp Trigger* responde a
     verificação (`hub.challenge`) sozinho.
   - Depois de **Verify and save**, em **Webhook fields** assine o campo
     **`messages`**.
   - Cada app da Meta tem **um** callback. Use um app por ambiente.

**No n8n (workflow pronto no repositório)**

O workflow pronto para a API oficial da Meta está em `automacao/n8n/04-extratos-entrada-whatsapp-meta.json` — ele já trata a verificação `GET hub.challenge`, responde `200 OK` imediato no `POST` (evitando retries da Meta), checa o usuário/consentimento LGPD, baixa a mídia na Graph API, chama o Core IA e devolve a resposta ao usuário.

1. Preencha em `infra/.env` (o compose injeta tudo no container `n8n`):
   ```env
   META_WHATSAPP_API_VERSION=v22.0
   META_WHATSAPP_PHONE_NUMBER_ID=<Phone number ID da Meta>
   META_WHATSAPP_ACCESS_TOKEN=<Token permanente System User ou teste 24h>
   META_WHATSAPP_VERIFY_TOKEN=<valor gerado no infra/.env>
   ```
2. Recrie o container do n8n com o túnel ativo (`cd infra && docker compose --profile tunnel up -d`).
3. Importe `automacao/n8n/04-extratos-entrada-whatsapp-meta.json` na UI do n8n (`http://localhost:5678`) ou por CLI:
   ```powershell
   docker compose exec n8n n8n import:workflow --input=/workflows/04-extratos-entrada-whatsapp-meta.json
   ```
4. Abra o nó **Executar core IA**, selecione `Extratos · Core IA` no lugar de `COLE_AQUI_O_ID_DO_WORKFLOW_CORE` e **ative** o workflow.
5. No portal da Meta (**WhatsApp → Configuration → Webhook → Edit**):
   - **Callback URL:** `https://<NGROK_DOMAIN>/webhook/extratos/whatsapp-meta`
   - **Verify token:** exatamente o valor de `META_WHATSAPP_VERIFY_TOKEN` no seu `infra/.env`
   - Clique em **Verify and save** e, em **Webhook fields**, assine **`messages`**.

> A resposta automática só pode ser texto livre dentro de **24 h** depois da
> última mensagem do usuário. É o caso do bot, que sempre responde a um envio.

### 4.3 Vincular uma conta (os dois caminhos)

1. No perfil do app, o **telefone** precisa ser o número do WhatsApp. A máscara e
   o `+55` não importam.
2. Ative em **Perfil → Integrações → WhatsApp**: isso registra o consentimento
   `bot_whatsapp`.
3. Mande o PDF ou a foto do extrato para o número do bot.

---

## 5. Variáveis de ambiente: resumo

Todas em `infra/.env`. O compose injeta nos containers.

| Variável | Quem lê | Obrigatória para os bots | Observação |
|---|---|---|---|
| `INTERNAL_API_KEY` | backend **e** n8n | sim | o mesmo valor dos dois lados; autentica `/usuarios/telegram/**`, `/usuarios/whatsapp/**`, `/extratos/upload` (bots) e os callbacks |
| `N8N_CALLBACK_SECRET` | backend **e** n8n | não | HMAC do callback. Só preencha com o workflow 01 atualizado importado. |
| `TELEGRAM_BOT_USERNAME` | backend | Telegram | sem `@` |
| `N8N_WEBHOOK_PUBLIC_URL` | n8n (`WEBHOOK_URL`) | Telegram / Meta | URL HTTPS do túnel, com `/` no final |
| `FINTECH_API_URL` | n8n | já definida | o compose fixa `http://backend:8082` |
| `EVOLUTION_API_URL`, `EVOLUTION_INSTANCE`, `EVOLUTION_API_KEY` | n8n | só no caminho A | já no compose; a URL é fixa e a chave vem do `infra/.env` |
| `N8N_ENCRYPTION_KEY` | n8n | sim | se mudar, as credenciais (token do Telegram, Meta) ficam ilegíveis |

Segredos de terceiros **não** vão em variável: o token do bot do Telegram, o token
do System User da Meta e o App Secret ficam nas **Credentials** do n8n,
criptografados com `N8N_ENCRYPTION_KEY`.

---

## 6. Checklist de teste

- [ ] `POST http://localhost:5678/webhook/<webhookId>/webhook` responde **403
      "Provided secret is not valid"** depois de ativar o 03 (404 = não registrado).
      O `webhookId` é o do nó *Telegram Trigger*; na instância local em 05/12/2026 era
      `2aa2bd29-0c10-4337-81b4-997f4510a831`.
- [ ] O `getWebhookInfo` do bot mostra a URL do túnel e nenhum erro.
- [ ] Perfil → Integrações → Telegram → o link abre o bot → "✅ Pronto".
- [ ] Mandar um PDF ao bot → o bot responde com o resumo → o extrato aparece em
      **Extratos** com status `pendente_revisao`.
- [ ] Mandar o mesmo PDF de novo → "recusado como duplicado".
- [ ] WhatsApp: `GET http://localhost:8082/usuarios/whatsapp/5511999998888` com
      `X-Internal-Api-Key` → 200 para um usuário com telefone e consentimento,
      404 sem consentimento.
- [ ] Mandar um PDF pelo WhatsApp → a resposta chega no mesmo número.
