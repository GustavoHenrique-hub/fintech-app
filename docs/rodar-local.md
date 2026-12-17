# Rodar o FinSight localmente: passo a passo

Roteiro curto, do zero até o bot do Telegram respondendo. Os detalhes de cada
serviço estão em [`docker-local.md`](docker-local.md), e os dos bots em
[`bots-telegram-whatsapp-n8n.md`](bots-telegram-whatsapp-n8n.md).

## Do que você precisa

- **Docker Desktop** aberto: `winget install -e --id Docker.DockerDesktop`
- Conta grátis no **ngrok** (authtoken + domínio estático), só para os bots: <https://dashboard.ngrok.com>
- Uma chave do **Gemini**: <https://aistudio.google.com/apikey> (formato `AIza...`)
- Um bot do **Telegram** criado no @BotFather (`/newbot`), só para o bot

---

## 1. Configurar o `.env` (só na primeira vez)

```powershell
Copy-Item infra/.env.example infra/.env
```

Abra `infra/.env` e preencha os campos marcados `<<< PREENCHER >>>`. Os que
importam:

| Variável | Valor |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | o que você quiser |
| `INTERNAL_API_KEY` | um texto aleatório longo. Backend e n8n usam o mesmo. |
| `N8N_ENCRYPTION_KEY` | um texto aleatório longo. **Não troque depois**, senão as credenciais salvas no n8n ficam ilegíveis. |
| `TELEGRAM_BOT_USERNAME` | o username do bot, sem `@` (ex.: `finsight_app_test_bot`) |
| `N8N_WEBHOOK_PUBLIC_URL` | deixe vazio por enquanto. Ela é preenchida no passo 5. |

## 2. Subir a stack

Na raiz do projeto:

```powershell
.\subir.cmd
```

Isso abre uma janela com o `docker compose up -d --build` e os logs. O primeiro
build demora. Para derrubar: `.\subir.cmd down`.

Confira se tudo ficou `healthy`:

```powershell
docker compose -f infra/docker-compose.yml ps
```

| O quê | Onde |
|---|---|
| App | http://localhost:3000 |
| Swagger | http://localhost:8082/swagger-ui.html |
| n8n | http://localhost:5678 |
| Postgres (DBeaver) | `localhost:5433`, banco `fintech_app_dev` |

## 3. Banco (só na primeira vez, ou se o banco veio de antes)

O backend cria as tabelas sozinho (`ddl-auto: update`). Para dados de exemplo,
rode `scripts/fintechapp_carga.sql` no DBeaver.

Se o banco é **anterior a 05/12/2026**, rode uma vez a migração que torna o CPF
opcional:

```powershell
Get-Content scripts/migracao_cpf_opcional.sql | docker compose -f infra/docker-compose.yml exec -T postgres psql -U <POSTGRES_USER> -d fintech_app_dev
```

## 4. n8n (só na primeira vez)

1. Abra http://localhost:5678 e crie a conta de owner.
2. Importe os workflows:
   ```powershell
   docker compose -f infra/docker-compose.yml exec n8n n8n import:workflow --separate --input=/workflows
   ```
3. Crie as credenciais em **Credentials → New**:
   - **Google Gemini(PaLM) Api**: Host `https://generativelanguage.googleapis.com`
     e a sua chave `AIza...`. Selecione essa credencial no nó *Gemini · Extrair +
     Classificar* do workflow 01.
   - **Telegram API**: o token do BotFather. Selecione essa credencial no
     *Telegram Trigger* e em todos os nós de envio do workflow 03.
4. Nos workflows 02, 03 e 04, abra o nó **Executar core IA** e escolha o workflow
   **01 · Core IA** no lugar de `COLE_AQUI_O_ID_DO_WORKFLOW_CORE`.
5. Ative o **01** e o **02**. Com isso, o upload de extrato pelo app já funciona.

## 5. Telegram (sempre que for usar o bot)

O Telegram só entrega mensagens em um endereço HTTPS público. Quem dá esse
endereço é o serviço `ngrok` do compose, exclusivo do n8n e com domínio fixo:
os passos abaixo são feitos **uma vez**.

1. Em `infra/.env`, preencha `NGROK_AUTHTOKEN`, `COMPOSE_PROFILES=tunnel`,
   `NGROK_DOMAIN=<seu-dominio>.ngrok-free.dev` e a URL com a barra no final:
   ```
   N8N_WEBHOOK_PUBLIC_URL=https://<seu-dominio>.ngrok-free.dev/
   ```
2. Crie `infra/ngrok/policy.yaml` copiando `infra/ngrok/policy.example.yaml`.
   O túnel só deixa passar os webhooks: o editor do n8n continua em
   `http://localhost:5678`.
3. Suba o túnel:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d ngrok
   ```
4. Recrie o n8n:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d n8n
   ```
5. **Desative e reative** o workflow **03 · Entrada Telegram**, pelo interruptor
   no editor do n8n ou pelo terminal:
   ```powershell
   docker exec fintech-n8n n8n unpublish:workflow --id=mbCgWmSe0sAwzYpg
   ```
   ```powershell
   docker exec fintech-n8n n8n publish:workflow --id=mbCgWmSe0sAwzYpg
   ```
   Os IDs acima são os da instância local. Numa instância nova, veja os seus com
   `docker exec fintech-n8n n8n list:workflow`.
6. Confira se o Telegram recebeu a URL nova:
   ```powershell
   (Invoke-RestMethod "https://api.telegram.org/bot<TOKEN>/getWebhookInfo").result
   ```
   `url` precisa ser `https://<seu-dominio>.ngrok-free.dev/webhook/fintech-extratos-telegram/webhook`.

**Vincular a conta (uma vez por usuário):** no app, vá em **Perfil →
Integrações → Telegram → Gerar link**. Se o botão START BOT da página não fizer
nada (acontece quando você usa o Telegram pelo navegador), mande
`/vincular <código>` ao bot. O código vale 10 minutos.

**Testar:** mande ao bot um arquivo de `scripts/extratos-teste/`. Ele responde
"✅ Extrato … processado: N lançamentos aguardando sua revisão no app".


## 6. Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `ERR_NGROK_` nos logs do `fintech-ngrok` | `docker logs fintech-ngrok`: authtoken ou domínio errado no `infra/.env`, ou o mesmo domínio já aberto por outro ngrok (no host) |
| O bot não responde | `getWebhookInfo`: se a URL não for a do ngrok, refaça os passos 5.4 e 5.5. Em `http://localhost:4040` dá para ver se o Telegram chegou e qual status recebeu |
| "Não consegui registrar esse extrato… duplicado" | É a mensagem genérica de falha no upload. Olhe `docker logs fintech-backend --since 10m`. |
| Erro do Gemini no workflow 01 | A credencial não está selecionada no nó *Gemini · Extrair + Classificar*, ou a cota grátis acabou |
| `Required request parameter 'usuarioId'` | O workflow 03 ou 04 importado é anterior a 05/12/2026. Reimporte do repositório e reconfigure as credenciais. |

Mais detalhes e o histórico destes problemas:
[`sessao-2026-12-05-cpf-e-telegram.md`](sessao-2026-12-05-cpf-e-telegram.md).
