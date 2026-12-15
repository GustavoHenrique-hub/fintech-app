# 💸 FinTech App

![Java](https://img.shields.io/badge/Java-17-blue?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.x-brightgreen?logo=springboot)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)

> Sistema de controle financeiro pessoal com importação automática de extratos bancários via PDF, classificação por IA e relatórios detalhados.

---

## 📁 Estrutura do repositório

```
fintech-app/
├── .claude/skills/         # Skills do Claude Code usadas neste projeto
├── backend/fintech_app/    # API REST — Java 17 + Spring Boot 4
├── frontend/fintech_app/   # Interface — React 18 + Vite
├── mobile/fintech_app/     # App Mobile — React Native + Expo Go (Android e iOS)
├── infra/                  # Docker Compose, Dockerfiles e nginx
├── automacao/n8n/          # Workflows de importação de extratos (JSON)
├── docs/                   # Documentação, ADRs e diagramas
├── scripts/                # SQL de schema/carga e auto-commit
├── organizacao/            # Roadmap, to-do list e planejamento
└── about/                  # Entregas FIAP e grafo de conhecimento do código (graphify)
```

---

## ⚙ Pré-requisitos

Antes de rodar o projeto, instale:

| Ferramenta | Versão | Download |
|---|---|---|
| Java JDK | 17+ | [adoptium.net](https://adoptium.net) |
| Maven | 3.9+ | [maven.apache.org](https://maven.apache.org) |
| Node.js | 20+ | [nodejs.org](https://nodejs.org) |
| Docker Desktop | Latest | [docker.com](https://www.docker.com/products/docker-desktop) |
| Git | Latest | [git-scm.com](https://git-scm.com) |

---

## 🚀 Setup local

### Opção A — tudo em Docker (recomendado)

Sobe frontend, backend, PostgreSQL, n8n e os serviços de apoio do n8n no Docker
Desktop, de uma vez. Detalhes completos em [`docs/docker-local.md`](docs/docker-local.md).

**Jeito mais curto (Windows):** na raiz do repositório, rode

```powershell
.\subir.cmd
```

Ele abre o Docker Desktop se precisar, cria o `infra/.env` com segredos aleatórios
na primeira vez e sobe a stack numa janela com os logs. Para parar: `.\subir.cmd down`.

**Passo a passo manual (PowerShell):**

```powershell
git clone https://github.com/GustavoHenrique-hub/fintech-app.git
cd fintech-app\infra

Copy-Item .env.example .env   # preencha os campos marcados <<< PREENCHER >>> e "gerado pelo subir.cmd"
docker compose up -d --build  # primeira vez: o build do backend leva alguns minutos
docker compose ps             # espere todos ficarem (healthy)
```

Para gerar um valor aleatório para cada segredo do `.env`:

```powershell
[Convert]::ToBase64String((1..32|%{Get-Random -Max 256}))
```

| O quê | Onde |
|---|---|
| App | [localhost:3000](http://localhost:3000) (o nginx repassa `/api/*` para o backend) |
| Swagger | [localhost:8082/swagger-ui.html](http://localhost:8082/swagger-ui.html) |
| Health | [localhost:8082/actuator/health](http://localhost:8082/actuator/health) |
| n8n | [localhost:5678](http://localhost:5678) |
| PostgreSQL | `localhost:5433` (usuário e senha do `infra/.env`) |

> **App Mobile (Expo Go):** o app mobile roda **localmente fora do Docker** via
> Node/Expo (`cd mobile/fintech_app && npx expo start`). Veja detalhes em
> [`mobile/fintech_app/README.md`](mobile/fintech_app/README.md).

#### Comandos do dia a dia

Rode dentro de `infra\`:

| Para quê | Comando |
|---|---|
| Subir tudo (rebuild se o código mudou) | `docker compose up -d --build` |
| Ver o estado e o healthcheck | `docker compose ps` |
| Ver os logs de um serviço | `docker compose logs -f backend` |
| Rebuildar só um serviço | `docker compose up -d --build frontend` |
| Parar (mantém os dados) | `docker compose down` |
| Parar e **apagar** banco e n8n | `docker compose down -v` |
| Abrir o psql | `docker compose exec postgres psql -U fintech -d fintech_app_dev` |
| Carregar a massa de teste | `Get-Content ..\scripts\fintechapp_carga.sql \| docker compose exec -T postgres psql -U fintech -d fintech_app_dev` |
| Subir também o WhatsApp (Evolution API) | `docker compose --profile whatsapp up -d` |

O banco sobe vazio: o Hibernate cria as tabelas no primeiro boot do backend. Crie
uma conta pela tela de cadastro, ou carregue a massa de teste depois que o backend
ficar `healthy`.

Na primeira subida, importe os workflows de automação no n8n:

```powershell
docker compose exec n8n n8n import:workflow --separate --input=/workflows
```

Depois cadastre a credencial **Google Gemini(PaLM) Api** na UI do n8n e ative o workflow
`Extratos · Entrada App (backend)`. Credenciais não vêm no export do JSON.

Os dados ficam em volumes nomeados e sobrevivem a `down` e a rebuilds:
`pgdata` (banco), `n8n_data` (workflows, credenciais e execuções do n8n),
`backend_uploads` (PDFs enviados) e `evolution_instances` (sessão do WhatsApp).

### Opção B — rodar na máquina

Útil para desenvolver com hot-reload. O banco e o n8n continuam vindo do Docker.

```bash
cd infra && docker compose up -d postgres n8n

# backend  → http://localhost:8082
cd backend/fintech_app
./mvnw spring-boot:run

# frontend → http://localhost:3000
cd frontend/fintech_app
npm install && npm run dev
```

O backend precisa de `DB_USERNAME`, `DB_PASSWORD` e `INTERNAL_API_KEY` no
ambiente — os mesmos valores que estão em `infra/.env` — e de `DB_PORT=5433`,
a porta que o Postgres do Docker publica no host.

> ⚠️ **As credenciais do banco que aparecem neste repositório (`infra/.env.example`
> e `infra/docker-compose.yml`) são somente para testes locais.**
> Não são usadas em produção. Em qualquer ambiente publicado, defina usuário e senha
> próprios via variáveis de ambiente.

---

## 🔑 Onde ficam as chaves e segredos

Tudo em **`infra/.env`** (copiado de `infra/.env.example`, ignorado pelo Git),
com uma exceção: as credenciais de terceiros do n8n ficam na UI dele.

| Segredo | Onde | Para quê |
|---|---|---|
| `POSTGRES_PASSWORD` | `infra/.env` | banco + datasource do backend (valor do exemplo: só para teste local) |
| `INTERNAL_API_KEY` | `infra/.env` | header `X-Internal-Api-Key` entre backend e n8n |
| `N8N_CALLBACK_SECRET` | `infra/.env` | HMAC do header `X-N8N-Signature` |
| `N8N_ENCRYPTION_KEY` | `infra/.env` | criptografa as credenciais salvas no n8n |
| `SANDBOX_*`, `SEARXNG_SECRET` | `infra/.env` | segredos internos do n8n Assistant (só precisam ser aleatórios) |
| `EVOLUTION_API_KEY` | `infra/.env` | apikey da Evolution API (WhatsApp), lida também pelo n8n |
| Chave do Gemini | UI do n8n → Credentials | nó *Gemini · Extrair + Classificar* |
| Token do bot Telegram | UI do n8n → Credentials | workflow 03 |
| Chave da Evolution API | UI do n8n → Credentials | workflow 04 |

---

## 🧪 Rodar os testes

```bash
# Backend — testes unitários e de integração
cd backend/fintech_app
./mvnw verify

# Frontend — testes de componentes
cd frontend/fintech_app
npm test
```

---

## 🐳 Serviços do Docker Compose

Definidos em [`infra/docker-compose.yml`](infra/docker-compose.yml).

| Serviço | Porta no host | Imagem / build | Healthcheck | Espera por |
|---|---|---|---|---|
| `postgres` | 5433 | `postgres:16-alpine` | `pg_isready` | — |
| `backend` | 8082 | Spring Boot 4 / Java 17, WAR executável | `/actuator/health` | `postgres` healthy |
| `frontend` | 3000 | build do Vite servido por nginx (proxy `/api` → backend) | `GET /` | `backend` healthy |
| `n8n` | 5678 | `n8nio/n8n`, self-hosted, Community Edition (gratuito) | `/healthz` | `sandbox-api` e `searxng` healthy |
| `sandbox-certs` | — | gera os certificados mTLS do sandbox (roda uma vez e sai) | — | — |
| `sandbox-api` | — | sandbox de código do n8n Assistant | `/healthz` | `sandbox-certs` concluído |
| `sandbox-runner-1` | — | Docker-in-Docker que executa o código do sandbox | processo do runner | `sandbox-api` healthy |
| `searxng` | — | web search do n8n Assistant | `/healthz` | — |
| `evolution` | 8085 | Evolution API do bot de WhatsApp (**opcional**, `--profile whatsapp`) | `GET /` | `postgres` healthy |

O bot do Telegram não precisa de serviço próprio: roda dentro do n8n. Telegram e
WhatsApp pela Meta precisam de uma URL pública para o n8n (veja
[`docs/bots-telegram-whatsapp-n8n.md`](docs/bots-telegram-whatsapp-n8n.md)).

---

## 🌿 Estratégia de branches

| Branch | Uso |
|---|---|
| `main` | Versão estável |
| `dev` | Integração do desenvolvimento |
| `feature/*` | Novas funcionalidades |
| `hotfix/*` | Correções urgentes em produção |

**Regra:** nunca commitar diretamente em `main` ou `dev`. Sempre abrir um Pull Request.

---

## 📦 Tecnologias utilizadas

**Backend**
- Java 17 + Spring Boot 4
- PostgreSQL 16 (Spring Data JPA)
- Autenticação por token de sessão + senhas com BCrypt
- PDFBox, Apache POI e Commons CSV (leitura de extratos PDF, XLS e CSV)
- Springdoc OpenAPI (Swagger)

**Frontend**
- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Query
- ApexCharts

**Automação**
- n8n self-hosted (entrada de extratos pelo app, Telegram e WhatsApp)
- Google Gemini API (extração e classificação de transações)

---

## 👥 Time

| Nome | Papel |
|---|---|
| Gustavo | Desenvolvimento \| Estrutura de Dados \| Regras Negociais \| Organização \| Documentação \| Infraestrutura |

---

> Dúvidas? Abra uma [issue](https://github.com/GustavoHenrique-hub/fintech-app/issues) ou entre em contato com o time.
