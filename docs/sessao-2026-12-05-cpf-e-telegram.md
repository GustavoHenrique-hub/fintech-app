# Sessão de 05/12/2026: CPF opcional e bot do Telegram funcionando

Registro do que mudou, do que deu errado e de como foi resolvido. Para subir
tudo do zero, veja [`rodar-local.md`](rodar-local.md). Para a configuração
completa dos bots, veja [`bots-telegram-whatsapp-n8n.md`](bots-telegram-whatsapp-n8n.md).

**Resultado:** um PDF enviado ao `@finsight_app_test_bot` foi lido pela IA e os
10 lançamentos ficaram aguardando revisão no app.

---

## 1. CPF deixou de ser obrigatório

O app ainda não tem open finance, então o CPF não serve para nada hoje. Ele saiu
das telas e passou a ser opcional em todas as camadas. A coluna continua no
banco, para voltar quando houver integração com bancos.

| Camada | O que mudou |
|---|---|
| Frontend | O campo saiu do cadastro (`CadastroPage.tsx`). A linha do CPF, o botão de mostrar e a nota "dado sensível" saíram do perfil (`ProfileScreen.tsx`). `cpf` virou opcional em `UsuarioRequest` (`types/api.ts`). O componente `InputCPF` e as funções `formatCPF`/`maskCPF` ficaram no projeto. |
| Backend | `@NotBlank` saiu de `UsuarioRequestDTO.cpf`. `Usuario.validar()` não exige mais CPF. CPF em branco vira `null` no construtor de `Usuario`, para não colidir na restrição `UNIQUE`. `UsuarioEntity`: `@Column(unique = true)`, sem `nullable = false`. |
| Banco | `scripts/fintechapp_schema.sql`: `cpf VARCHAR(255) NULL`. `scripts/fintech_app_DBCREATION.sql` (SQL Server): coluna `NULL` e índice único filtrado (`WHERE cpf IS NOT NULL`), porque no SQL Server um `UNIQUE` aceita um único `NULL`. |
| Migração | `scripts/migracao_cpf_opcional.sql`. Já rodou no `fintech_app_dev`. |
| Teste | `domain/usuario/UsuarioTest.java`: aceita sem CPF, branco vira `null`, CPF informado é mantido. |

**Por que a migração é um script à parte:** o Hibernate (`ddl-auto: update`)
cria colunas, mas nunca remove um `NOT NULL` que já existe. Banco novo, criado
pelo schema, já nasce certo. Banco antigo precisa do script:

```powershell
Get-Content scripts/migracao_cpf_opcional.sql | docker compose -f infra/docker-compose.yml exec -T postgres psql -U <POSTGRES_USER> -d fintech_app_dev
```

No Postgres, a restrição `UNIQUE` aceita vários `NULL`. Ela só barra dois
usuários com o mesmo CPF quando o CPF for informado.

**Conferido:** `POST /usuarios` sem `cpf` responde 201 com `"cpf": null`.

**Falhas conhecidas, anteriores a esta sessão e sem relação com o CPF:**
`ContaFinanceiraControllerTest` (2) e `ContaFinanceiraTest` (1) já falhavam no
commit `3fe07c6`.

---

## 2. Telegram: o que travava e como foi resolvido

Os problemas apareceram um de cada vez, nesta ordem.

| # | Sintoma | Causa | Solução |
|---|---|---|---|
| 1 | `cloudflared` não é reconhecido logo depois do `winget install` | O terminal foi aberto antes da instalação e não tem o PATH novo | Abrir outro terminal, ou rodar `& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:5678` |
| 2 | O bot não responde a nada | `N8N_WEBHOOK_PUBLIC_URL` não estava no `infra/.env`, então o n8n informava `http://localhost:5678/` ao Telegram | Colocar a URL do túnel no `.env` e recriar o n8n |
| 3 | Continuou sem responder depois de reiniciar o túnel | No túnel grátis a URL **muda a cada reinício**, e o Telegram seguia mandando para a antiga (visto no `getWebhookInfo`) | Atualizar o `.env`, recriar o n8n e **desativar e reativar o workflow 03**. Só na ativação o n8n chama o `setWebhook` |
| 4 | O botão **START BOT** da página `t.me/...` não faz nada | Ele abre o app do Telegram instalado no PC, e o uso era pelo navegador (web.telegram.org) | Mandar `/vincular <código>` (ou `/start <código>`) na conversa, instalar o Telegram Desktop ou abrir o link no celular |
| 5 | "Não consegui registrar esse extrato… duplicado" a cada envio. No backend: `Required request parameter 'usuarioId' … is not present` | No workflow 03, o nó **base64 → binário** entrega só o binário. O upload lia `{{ $json.usuarioId }}` e `{{ $json.contaId }}` do item anterior, que já vinham vazios | O upload agora lê `{{ $('Montar contexto').first().json.usuarioId }}` (e `contaId`). O workflow 04 tinha o mesmo defeito e também foi corrigido |

A mensagem "duplicado" do bot é o texto **genérico** de falha no upload. Antes de
supor duplicidade, olhe o log do backend.

### Outros ajustes

- `infra/docker-compose.yml`: além de `WEBHOOK_URL`, o n8n 3.x passa a receber
  `N8N_WEBHOOK_URL`, o nome novo que ele pede no aviso de inicialização. As duas
  vêm de `N8N_WEBHOOK_PUBLIC_URL`.
- `docs/bots-telegram-whatsapp-n8n.md`: o caminho do webhook estava errado
  (`/webhook/fintech-extratos-telegram/webhook`). O real é
  `/webhook/<webhookId do nó Telegram Trigger>/webhook`, que na instância local é
  `2aa2bd29-0c10-4337-81b4-997f4510a831`.
- Comandos do menu do bot (BotFather → `/setcommands`):
  ```
  start - Iniciar e vincular sua conta (pelo link do app)
  vincular - Vincular sua conta com o código gerado no app
  meuid - Mostrar o ID deste chat
  ajuda - Como usar o bot
  ```
  Esse menu é só visual. Quem responde aos comandos é o workflow 03 do n8n.

---

## 3. Truques de diagnóstico que funcionaram

**Para onde o Telegram está mandando as mensagens.** Não cole a saída com o token
em lugar nenhum:

```powershell
(Invoke-RestMethod "https://api.telegram.org/bot<TOKEN>/getWebhookInfo").result
```

`url` precisa ser a do túnel atual, e `last_error_message` deve vir vazio.

**URL atual do túnel grátis**, sem procurar no meio do log do `cloudflared`:

```powershell
Invoke-RestMethod http://127.0.0.1:20241/quicktunnel
```

**O webhook do n8n está registrado?**

```powershell
Invoke-WebRequest -Method Post -Uri http://localhost:5678/webhook/2aa2bd29-0c10-4337-81b4-997f4510a831/webhook -ContentType application/json -Body '{}' -SkipHttpErrorCheck
```

| Resposta | Significado |
|---|---|
| 403 "Provided secret is not valid" | Registrado. Só o Telegram tem o segredo que libera a chamada. |
| 404 "is not registered" | O workflow não está ativo. |

`-SkipHttpErrorCheck` só existe no PowerShell 7. No 5.1, a resposta aparece
como erro, mas o código continua visível.

**Desativar e reativar um workflow pelo terminal** (força o `setWebhook`):

```powershell
docker exec fintech-n8n n8n unpublish:workflow --id=mbCgWmSe0sAwzYpg
```

Espere o webhook responder 404 e depois:

```powershell
docker exec fintech-n8n n8n publish:workflow --id=mbCgWmSe0sAwzYpg
```

IDs dos workflows na instância local:

| ID | Workflow |
|---|---|
| `gHRa6JOe5DW8avJF` | 01 · Core IA |
| `EOItEXTAHfGhYbGG` | 02 · Entrada App |
| `mbCgWmSe0sAwzYpg` | 03 · Entrada Telegram |
| `hQyt7ZG31YvaFagg` | 04 · Entrada WhatsApp |

**Importar um workflow corrigido no n8n.** A importação desativa o workflow, por
isso é preciso publicar de novo em seguida:

```powershell
docker cp automacao/n8n/03-extratos-entrada-telegram.json fintech-n8n:/tmp/wf03.json
```

```powershell
docker exec fintech-n8n n8n import:workflow --input=/tmp/wf03.json
```

```powershell
docker exec fintech-n8n n8n publish:workflow --id=mbCgWmSe0sAwzYpg
```

O JSON do repositório vem com `COLE_AQUI_O_ID_DO_WORKFLOW_CORE` e sem
credenciais. Para atualizar a cópia que já está configurada, exporte a do n8n
(`n8n export:workflow --id=…`), aplique a mudança nela e importe.

No Git Bash, use `MSYS_NO_PATHCONV=1` antes de comandos `docker exec` com
`/tmp/...`, senão o caminho vira `C:/Users/.../Temp`.

---

## 4. Segurança

- O token do bot apareceu inteiro num print durante a sessão. Como é um bot de
  teste, o risco é baixo, mas o recomendado é trocar: BotFather → `/revoke` →
  colar o token novo em n8n → **Credentials → Telegram account** → desativar e
  reativar o workflow 03.
- O token do bot, a chave do Gemini e a apikey da Evolution ficam nas
  **Credentials** do n8n, criptografadas com `N8N_ENCRYPTION_KEY`. Nunca vão
  no Git.

---

## 5. Próximo passo: WhatsApp

O que já está pronto:
- O workflow 04 está corrigido (o mesmo defeito do `usuarioId`).
- O backend tem `GET /usuarios/whatsapp/{numero}`.
- O app tem **Perfil → Integrações → WhatsApp**, que registra o consentimento
  `bot_whatsapp`.

O que falta (caminho A, Evolution API; detalhes na seção 4.1 de
[`bots-telegram-whatsapp-n8n.md`](bots-telegram-whatsapp-n8n.md)):

1. Subir a Evolution: `docker compose -f infra/docker-compose.yml --profile whatsapp up -d`.
2. Criar a instância `fintech` e parear pelo QR code. Use um **chip de teste**,
   porque a Evolution não é oficial e o número pode ser banido.
3. Apontar o webhook da Evolution para `http://n8n:5678/webhook/extratos/whatsapp`.
   Não precisa de túnel, porque os dois estão na mesma rede Docker.
4. No workflow 04, conferir se o nó *Executar core IA* aponta para o workflow 01,
   e ativar.
5. No app, deixar o telefone do perfil igual ao do WhatsApp e ativar a integração.
