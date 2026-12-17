# Segurança do FinSight — auditoria e endurecimento

Data: 07/12/2026 · Branch: `dev` · Referências: OWASP ASVS 4.0, OWASP API Security Top 10 (2023), PCI-DSS 4.0, LGPD.

Caminhos abreviados: `B/` = `backend/fintech_app/src/main/java/com/enterprise/gustadev/fintech_app/`, `F/` = `frontend/fintech_app/src/`.
As linhas apontam para o código **atual**, já corrigido. Onde o achado foi removido, a linha aponta para o lugar da correção.

---

## 1. Achados

Legenda de status: **corrigido** = resolvido nesta rodada, com teste · **parcial** = mitigado, ainda há trabalho · **pendente** = só documentado (backlog na seção 5).

| ID | Sev. | Arquivo:linha | Descrição | Status |
|----|------|---------------|-----------|--------|
| S01 | Crítica | `B/adapters/out/security/BCryptSenhaEncoderAdapter.java:34` | Senhas eram gravadas e comparadas **em texto puro**: o commit a6e47ee tinha removido o BCrypt. | corrigido |
| S02 | Crítica | todos os controllers (ex.: `B/adapters/in/web/transacao/TransacaoController.java`) | **BOLA/IDOR**: nenhum endpoint conferia se o recurso pertence ao usuário da sessão. Qualquer usuário logado lia, alterava, estornava e apagava contas, transações, extratos, snapshots, economias, notificações e consentimentos de outros. | corrigido |
| S03 | Crítica | `B/adapters/in/web/usuario/UsuarioController.java:121` | `GET /usuarios` listava **todos** os usuários, com e-mail, telefone e CPF. | corrigido |
| S04 | Crítica | `B/adapters/in/web/usuario/UsuarioController.java:165` | `PATCH /usuarios/{id}` e `/usuarios/{id}/senha` funcionavam sobre **outra conta**. | corrigido |
| S05 | Crítica | `B/adapters/in/web/extrato/AutenticacaoCallbackN8n.java:58`, `ExtratoController.java:115` | A chave interna do n8n era **fail-open**: sem `INTERNAL_API_KEY` configurada, qualquer valor passava. O filtro libera `/extratos/upload` quando vem o header `X-Internal-Api-Key`, então qualquer um fazia upload anônimo para qualquer usuário e conta. | corrigido |
| S06 | Alta | `B/adapters/in/web/usuario/UsuarioController.java:96` | Mass assignment no cadastro: `telegramChatId`, `whatsappChatId` e `emailVerificado` vinham do cliente. Dava para sequestrar o bot de outra pessoa e se marcar como verificado. | corrigido |
| S07 | Alta | `B/adapters/in/web/filter/SessaoTokenFilter.java:88`, `B/application/auth/usecase/LoginUseCase.java:69` | Tokens de sessão ficavam em texto puro no banco (um vazamento do banco expunha sessões válidas), eram UUID e valiam 30 dias. | corrigido |
| S08 | Alta | `B/adapters/in/web/auth/AuthController.java:59` | Login e cadastro sem limite de tentativas (força bruta e credential stuffing). Havia enumeração de contas pelo tempo de resposta. | corrigido |
| S09 | Alta | `B/adapters/in/web/filter/SessaoTokenFilter.java:50` | Rotas públicas usavam `startsWith`, então caminhos como `/auth/login/../usuarios` ou com `;` podiam pular a autenticação. Além disso, `GET /usuarios` era público. | corrigido |
| S10 | Alta | `B/application/transacaocancelada/usecase/CancelarTransacaoUseCase.java:53` | Cancelar uma transação já estornada (ou cancelar a própria linha de estorno) **revertia o saldo duas vezes**. Lançamento PENDENTE (fora do saldo) também era "revertido". | corrigido |
| S11 | Alta | `B/adapters/in/web/transacaocancelada/TransacaoCanceladaController.java:64` | `canceladoPor`, `ipOrigem` e `valorOriginal` vinham do cliente, o que deixava a trilha de cancelamento forjável. | corrigido |
| S12 | Alta | `B/domain/transacao/model/Transacao.java:116` | Estorno de transação já cancelada (ARQUIVADA) revertia o valor de novo. | corrigido |
| S13 | Alta | `B/adapters/out/persistence/contafinanceira/ContaFinanceiraRepositoryAdapter.java`, `TransacaoRepositoryAdapter.java` | Condição de corrida: dois estornos simultâneos, ou lançamentos concorrentes, perdiam atualizações de saldo (read-modify-write sem trava). | corrigido (trava pessimista; validar no Postgres) |
| S14 | Alta | `B/adapters/in/web/transacao/TransacaoController.java` | Sem idempotência: duplo clique ou retry criava o lançamento duas vezes. | corrigido (`Idempotency-Key`) |
| S15 | Alta | `B/adapters/in/web/extrato/dto/ExtratoRequestDTO.java:9`, `B/adapters/out/storage/arquivo/ArmazenamentoArquivoLocalAdapter.java:58` | `arquivoUuid` vinha do cliente sem validação, e o reenvio lia `<dir>/<uuid>.<ext>`: **path traversal** (leitura de arquivo arbitrário). | corrigido |
| S16 | Alta | `B/application/extrato/parser/DetectorFormatoExtrato.java:37` | O upload confiava só na extensão, sem magic bytes. Um executável renomeado para `.pdf` era aceito e repassado ao n8n. | corrigido |
| S17 | Média | `B/application/extrato/parser/PdfExtratoParser.java`, `XlsExtratoParser.java` | DoS por PDF gigante (memória/páginas) e por zip bomb em XLSX. | corrigido (limites) |
| S18 | Alta | `B/src/main/resources/application.yaml:86` | `BasicBinder: TRACE` gravava em log os **parâmetros SQL**, incluindo senhas e tokens, em todos os perfis. | corrigido |
| S19 | Média | `B/adapters/in/web/exception/GlobalExceptionHandler.java:134` | Exceções devolviam mensagens internas (classe, SQL, enum) ao cliente. | corrigido |
| S20 | Média | `B/domain/shared/util/CodeGenerator.java` | Códigos gerados com `java.util.Random`, que é previsível. | corrigido (`SecureRandom`) |
| S21 | Média | `B/src/main/resources/application-prd.yaml:14`, `application.yaml:46` | Swagger ativo em prd; actuator com detalhes. | corrigido |
| S22 | Média | `B/adapters/in/web/seguranca/CabecalhosSegurancaFilter.java`, `infra/nginx.conf` | Sem cabeçalhos de segurança (CSP, nosniff, XFO, Referrer-Policy, HSTS). O nginx anunciava a versão. | corrigido |
| S23 | Média | `infra/nginx.conf` | O proxy repassava o `X-Forwarded-For` do cliente, o que permitiria burlar o limite por IP. Swagger e actuator ficavam acessíveis por `/api/`. | corrigido |
| S24 | Média | `infra/docker-compose.yml` | Postgres, backend, n8n e Evolution publicados em `0.0.0.0` (visíveis na rede local). | corrigido (`127.0.0.1`) |
| S25 | Média | DTOs (`TransacaoRequestDTO.java:5` e outros) | Valores monetários sem limite de escala nem de magnitude; strings sem tamanho máximo. | corrigido (`@Digits(13,2)`, `@Size`) |
| S26 | Média | `B/domain/auth/model/PoliticaSenha.java` | Nenhuma política de senha; senhas acima de 72 bytes eram truncadas em silêncio pelo BCrypt. | corrigido (8..72 bytes) |
| S27 | Média | `B/adapters/in/web/usuario/UsuarioController.java:165` | Trocar a senha não derrubava as outras sessões. | corrigido |
| S28 | Alta | `automacao/n8n/04-extratos-entrada-whatsapp.json:32` | O webhook `extratos/whatsapp` do n8n não tem autenticação. Quem conhece a URL forja mensagens "de" qualquer número. | pendente (backlog B1) |
| S29 | Alta | `B/application/usuario/usecase/BuscarUsuarioPorWhatsappUseCase.java:21` | O bot de WhatsApp identifica o usuário pelo `telefone` do cadastro, que **não é verificado**: quem cadastra o número de outra pessoa recebe os extratos dela. Mitigado pela exigência de consentimento `bot_whatsapp`. | parcial (backlog B2) |
| S30 | Média | `B/application/extrato/usecase/ImportarExtratoUseCase.java:107` | A deduplicação por hash é **global**: "arquivo já importado" revela que outro usuário enviou o mesmo extrato. | pendente (backlog B6) |
| S31 | Média | `B/adapters/in/web/banco/BancoController.java:55`, `categoria/CategoriaController.java:49` | Qualquer usuário cria bancos e categorias globais (dados compartilhados). | parcial (09/12: `POST /bancos` só com a chave de administração; `POST /categorias` com validação e limite por usuário; falta categoria com dono, backlog B7) |
| S32 | Média | `F/services/api.ts:15` | O token de sessão fica em `localStorage`; um XSS conseguiria lê-lo. Não há sink de XSS hoje (nenhum `dangerouslySetInnerHTML`) e a nova CSP reduz o risco. | pendente (backlog B3) |
| S33 | Média | `infra/docker-compose.yml:142,306` | As imagens `n8n` e `searxng` usam `:latest` (supply chain, builds não reproduzíveis). | pendente (backlog B9) |
| S34 | Baixa | `infra/docker-compose.yml:152` | `N8N_SECURE_COOKIE=false`: precisa ser `true` quando houver HTTPS. | pendente (backlog B9) |
| S35 | Média | `B/application/analiseia/` (feature nova, em andamento) | A análise por IA envia dados financeiros ao Google Gemini, uma transferência internacional (LGPD art. 33) que exige consentimento específico. O escopo por usuário está correto: `contaId` é filtrado nas contas do próprio usuário. | pendente (backlog B11) |
| S36 | Baixa | `B/adapters/in/web/seguranca/LimitadorTentativas.java`, `IdempotenciaRequisicoes.java` | O limitador e a idempotência ficam **em memória**: valem só para uma instância e zeram ao reiniciar. | pendente (backlog B8) |
| S37 | Baixa | banco (`usuarios.senha`) | Senhas legadas em texto puro só viram BCrypt no próximo login do usuário. | parcial (backlog B10) |
| S38 | Alta | `B/adapters/in/web/notificacao/DispositivoUsuarioController.java:80`, `B/application/notificacao/usecase/GerenciarDispositivoUsuarioUseCase.java:42` | **IDOR**: `DELETE /dispositivos?token=` desativava o token FCM de **qualquer** usuário, sem conferir o dono (endpoint novo das notificações push). | corrigido (09/12) |
| S39 | Média | `B/adapters/in/web/categoria/dto/CriarCategoriaRequestDTO.java`, `CategoriaController.java` | `POST /categorias` sem tamanho máximo, com `tipo` livre (500 em valor inválido) e sem limite: um script enchia o catálogo. | corrigido (09/12: `@Size`, `@Pattern`, 20/hora por usuário) |
| S40 | Média | `B/adapters/out/ia/GeminiAnaliseFinanceiraAdapter.java` | **Prompt injection**: descrições de lançamentos e nomes de categoria (texto do usuário ou de extrato) iam para o Gemini sem delimitação nem regra "isto é dado, não ordem"; a resposta não tinha teto de tamanho nem de itens. Impacto restrito à análise do próprio usuário. | corrigido (09/12) |
| S41 | Média | `B/adapters/in/web/analiseia/AnaliseFinanceiraIaController.java`, `B/application/analiseia/usecase/GerarAnaliseFinanceiraIaUseCase.java` | **Custo da chave de IA**: sem limite por usuário, `forcarAtualizacao=true` ou períodos variados chamavam o Gemini em loop; período sem teto (anos de dados num prompt só); cache em memória sem limite. | corrigido (09/12: 30 análises/h, 5 forçadas/h, período até 1 ano, cache até 5.000 entradas) |

Pontos verificados e aceitáveis:
- Não há `dangerouslySetInnerHTML` nem `eval` no frontend.
- A comparação da chave interna já era em tempo constante.
- O Dockerfile do backend roda como usuário não-root.
- O `.env.example` só tem placeholders.
- O CORS não é necessário: o SPA e a API saem da mesma origem pelo nginx.

---

## 2. O que foi alterado

### Decisão: endurecer o filtro próprio em vez de adotar o Spring Security

O app autentica com um token opaco e um único filtro (`SessaoTokenFilter`), sem papéis nem OAuth. Adotar o `spring-boot-starter-security` exigiria reescrever o fluxo de autenticação, a configuração de CORS/CSRF, os testes de controller (MockMvc passaria a exigir contexto de segurança) e a integração com o n8n. Na prática seria uma migração, não uma correção.

O risco real estava em **três pontos pequenos**, e foram corrigidos onde estavam:
- o casamento de rotas públicas;
- o token em claro;
- a ausência de autorização por objeto.

A autorização por objeto ficou centralizada num único componente (`ControleAcesso`), testável e fácil de auditar. Se o app ganhar papéis (admin), MFA ou OAuth, migrar para o Spring Security passa a valer a pena (backlog B12).

### Autenticação e sessão
- **BCrypt custo 12** (`BCryptSenhaEncoderAdapter`). As senhas legadas em texto puro continuam funcionando, comparadas em tempo constante, e são **regravadas em BCrypt no login**.
- **`PoliticaSenha`**: mínimo de 8 caracteres e máximo de 72 bytes, aplicada no cadastro e na troca de senha. O frontend (`AlterarSenhaModal`) segue o mesmo mínimo.
- **Token**:
  - 256 bits do `SecureRandom` em Base64 URL;
  - o banco guarda só o **SHA-256**;
  - validade configurável (`SESSAO_DURACAO_HORAS`, padrão 7 dias);
  - sessão expirada é apagada;
  - token com mais de 256 caracteres é recusado sem consultar o banco.
- **Login**:
  - limite de 20 tentativas por IP e 5 falhas por e-mail a cada 15 min; acima disso responde 429 com `Retry-After`;
  - hash fictício para e-mail inexistente, o que iguala o tempo de resposta;
  - auditoria de LOGIN (sucesso/falha) e LOGOUT.
- **Cadastro**: limite de 10 por IP por hora. Ignora `telegramChatId`, `whatsappChatId` e `emailVerificado` enviados pelo cliente.
- **Troca de senha**:
  - só da própria conta;
  - limite de 5 tentativas em 15 min;
  - derruba as outras sessões;
  - registra auditoria `PASSWORD_CHANGE`.
- **Filtro**:
  - rotas públicas comparadas por caminho exato;
  - caminhos ambíguos (`;`, `//`, `/./`, `/../`, `\`) nunca são liberados;
  - `GET /usuarios` deixou de ser público.

### Autorização (BOLA)
- **`ControleAcesso`**: `exigirProprioUsuario`, `exigirConta`, `exigirTransacao` e `exigirExtrato`. Recurso de outro usuário responde **404**, e não 403, para não confirmar que o ID existe.
- Aplicado em contas, transações (inclusive `revisar-lote` item a item e resumo), estornos, cancelamentos, extratos (criar, listar, buscar, remover, reenviar, cancelar, upload), snapshots, economias, notificações e consentimentos LGPD.
- O `usuarioId` e o `usuarioCode` passam a vir **da sessão**, não do corpo da requisição.

### Integração n8n / bots
- Chave interna **fail-closed**: se faltar ou tiver menos de 16 caracteres, toda chamada da automação é recusada.
- Assinatura HMAC do callback obrigatória quando há segredo, ou quando `N8N_EXIGIR_ASSINATURA=true`. Esse é o padrão em hml e prd.
- Upload pelo app: o `usuarioId` precisa ser o da sessão, e a conta precisa ser do usuário (regra já existente no use case).

### Integridade financeira
- Cancelamento recusa linha de estorno, transação já estornada e transação já cancelada. Só reverte o saldo se o valor já estava aplicado.
- O estorno recusa transações ARQUIVADAS.
- Limite de valor: `VALOR_MAXIMO = 9.999.999.999.999,99` e `@Digits(13,2)` em todos os DTOs monetários.
- **Trava pessimista** (`TravaPessimista`: `flush` + `refresh(PESSIMISTIC_WRITE)`) na leitura de conta e de transação dentro de transações de escrita. Não exige mudança de schema.
- **`Idempotency-Key`** em `POST /transacoes`:
  - a chave tem escopo por usuário e vale 24 h;
  - uma requisição duplicada em andamento recebe 409;
  - se a requisição falhar, a chave é liberada.
  - O frontend gera uma chave por formulário (reusada em clique duplo ou retry) e a renova depois do sucesso.
- O cancelamento usa o IP da conexão e o valor da própria transação; `canceladoPor` é sempre `usuario`.

### Upload de extratos
- Confere os magic bytes:
  - `%PDF-` nos primeiros 1024 bytes;
  - ZIP para XLSX;
  - OLE2 para XLS;
  - texto sem NUL nem cabeçalho binário para CSV/TXT.
- O `arquivoUuid` precisa ser um UUID; a extensão passa por whitelist (`[a-z0-9]{1,5}`); o caminho normalizado tem de ficar dentro do diretório de upload.
- PDF: memória limitada (32 MB em RAM e 128 MB em disco temporário) e no máximo 200 páginas.
- XLS/XLSX: limites do `ZipSecureFile` (razão de inflação, tamanho de entrada) e no máximo 50 000 linhas.
- Nome de arquivo limitado a 255 caracteres; as mensagens de erro são genéricas.

### Erros, logs e HTTP
- `GlobalExceptionHandler`:
  - erro de domínio → 400;
  - não encontrado → 404;
  - concorrência ou integridade → 409;
  - limite de tentativas → 429;
  - qualquer outro → 500 **genérico** (o detalhe fica só no log).
- `server.error.include-*: never`.
- Logs: o TRACE do Hibernate foi removido e o `show-sql` só fica ligado no perfil dev.
- Actuator expõe só `health`, sem detalhes. Swagger desligado em prd.
- `CabecalhosSegurancaFilter` em todas as respostas:
  - CSP `default-src 'none'`, nosniff, XFO DENY, Referrer-Policy, Permissions-Policy, COOP e CORP;
  - `Cache-Control: no-store`;
  - HSTS quando a requisição chega por HTTPS (`forward-headers-strategy: native`).
- `nginx.conf`:
  - `server_tokens off`;
  - CSP do SPA (permite só a própria origem e o Google Fonts);
  - cabeçalhos repetidos em `/assets/`;
  - `/api/actuator`, `/api/swagger-ui` e `/api/v3/api-docs` devolvem 404;
  - `X-Forwarded-For` é sobrescrito com `$remote_addr`.
- `docker-compose.yml`:
  - portas de postgres, backend, n8n e Evolution presas em `127.0.0.1`;
  - novas variáveis `N8N_EXIGIR_ASSINATURA` e `SESSAO_DURACAO_HORAS`.
- `CodeGenerator` passou a usar `SecureRandom`.

### Auditoria (LGPD art. 37)
`RegistroAuditoria` grava em `auditoria_eventos` os eventos de login, logout, troca de senha e cancelamento/estorno. Cada registro leva IP, user-agent e um correlation ID. A trilha não guarda o e-mail em claro, e a gravação nunca derruba a operação principal.

### Testes adicionados
- **Backend**:
  - `SessaoTokenFilterTest`, `AutenticacaoCallbackN8nTest`, `LimitadorEIdempotenciaTest`, `CabecalhosSegurancaFilterTest`;
  - `AuthControllerTest`, `UsuarioControllerTest`, `ExtratoControllerUploadTest`, `GlobalExceptionHandlerTest`;
  - `BCryptSenhaEncoderAdapterTest`, `LoginUseCaseTest`, `PoliticaSenhaTest`;
  - `CancelarTransacaoUseCaseTest`, `TransacaoIntegridadeTest`;
  - `DetectorFormatoExtratoTest`, `ArmazenamentoArquivoLocalAdapterTest`;
  - testes de ownership e idempotência em `ContaFinanceiraControllerTest` e `TransacaoControllerTest`.
- **Frontend**: `src/test/idempotencia-transacao.test.ts`.

---

## 3. Planos Gold / Premium — desenho de segurança

O objetivo é cobrar assinatura sem trazer dados de cartão para o FinSight, o que mantém o escopo PCI no mínimo.

1. **Nenhum dado de cartão passa pelo nosso servidor.**
   - Use o checkout hospedado ou os elementos tokenizados do provedor (Stripe Checkout/Elements, Mercado Pago Checkout Pro, Pagar.me Checkout).
   - O número do cartão vai do navegador direto ao provedor. Ficamos no **SAQ A** do PCI-DSS.
   - Guardamos só `customer_id`, `subscription_id`, a bandeira e os 4 últimos dígitos, que o provedor devolve.
   - Proibido logar o payload completo do provedor.
2. **Direito de acesso (entitlement) só no servidor.**
   - Criar a tabela `assinatura` com `usuario_id`, `plano` (FREE/GOLD/PREMIUM), `status` (ativa, em atraso, cancelada), `vigente_ate`, `provider_subscription_id` e `atualizado_em`.
   - Todo recurso pago passa por um componente `ControlePlano.exigir(sessao, Recurso.X)`, no mesmo padrão do `ControleAcesso`, e responde 402/403.
   - O frontend só **esconde** botões. Ele nunca decide acesso e nunca envia "plano" num corpo de requisição.
   - Limites de uso (por exemplo, número de análises por IA por mês) são contados no banco, por usuário.
3. **Webhook do provedor.**
   - Endpoint dedicado, como `POST /pagamentos/webhook/{provedor}`, fora da sessão de usuário.
   - **Assinatura verificada** sobre o corpo bruto (Stripe-Signature com tolerância de timestamp de 5 min, ou o HMAC do Mercado Pago), com segredo próprio vindo do secrets manager.
   - **Idempotência pelo `event_id`**: tabela `evento_pagamento` com chave única. Evento repetido responde 200 sem reprocessar.
   - Os eventos podem chegar fora de ordem. Antes de mudar o status, consulte o estado atual na API do provedor (por exemplo `GET subscription`), ou compare `created` com `atualizado_em`.
   - O plano só muda pelo webhook ou por essa reconciliação. **Nunca pelo redirect de "sucesso"** do checkout, porque o usuário controla essa URL.
4. **Ciclo de vida.**
   - Downgrade e cancelamento valem no fim do período (`vigente_ate`).
   - Falha de pagamento abre uma carência de N dias e depois volta ao FREE, sem apagar dados.
   - Toda mudança de plano entra na auditoria (`entidade = assinatura`).
5. **LGPD e fiscal.**
   - Base legal: execução de contrato.
   - Dados de cobrança ficam no provedor; nós guardamos só referências.
   - Retenção fiscal de 5 anos para as notas.
   - Informar o provedor como operador na política de privacidade.
6. **Antifraude.**
   - Limitar tentativas de checkout por usuário.
   - Usar o 3-D Secure do provedor.
   - Alertar quando houver muitos chargebacks.

---

## 4. Como verificar

- Backend: `cd backend/fintech_app && ./mvnw test`. Resultado nesta rodada: **247 testes, 0 falhas**.
- Frontend: `cd frontend/fintech_app && npx vitest run` passa com **7 testes**.
- `npx tsc --noEmit -p tsconfig.app.json` só falha em `AnaliseIaCard.tsx`, um arquivo novo de outro trabalho em andamento (variante `"outline"` do Button), e não por causa destas mudanças.

---

## 5. Backlog priorizado

| # | Prioridade | Item |
|---|-----------|------|
| B1 | Alta | Autenticar o webhook `extratos/whatsapp` do n8n: header secreto configurado na Evolution (`webhook.headers`) e conferido no nó Webhook (Header Auth), ou validar o `apikey` da instância. |
| B2 | Alta | Verificar o telefone antes de vincular o WhatsApp: código enviado pelo bot e confirmado no app, como já é feito no Telegram. Deixar de casar pelo `telefone` livre do cadastro. |
| B3 | Alta | Sessão em **cookie HttpOnly + Secure + SameSite=Strict** no lugar do `localStorage`, com um token CSRF de duplo envio. |
| B4 | Alta | **HTTPS** de ponta a ponta: certificado (Let's Encrypt), redirect 80→443, HSTS no nginx e `N8N_SECURE_COOKIE=true`. |
| B5 | Alta | **MFA** (TOTP) opcional para todos e obrigatório para os planos pagos; alerta de login em dispositivo novo; recuperação de senha com token de uso único e curta validade. |
| B6 | Média | Deduplicação de extrato com escopo **por usuário** (índice único `(usuario_id, hash)`). |
| B7 | Média | Papel de administrador: `POST /bancos` e `POST /categorias` só para admin, ou categorias por usuário. |
| B8 | Média | Limitador e idempotência no **Redis**, para valer entre instâncias e sobreviver a reinício; idempotência também no upload e no estorno. |
| B9 | Média | Fixar versões (digest) das imagens `n8n` e `searxng`; varredura de dependências (Dependabot / OWASP Dependency-Check / `npm audit`) no CI. |
| B10 | Média | Forçar a troca de senha das contas que ainda estão em texto puro: script que lista os hashes não-BCrypt e invalida essas senhas depois de N dias. |
| B11 | Média | LGPD na análise por IA: consentimento específico (novo `TipoConsentimentoLgpd`), minimização (enviar agregados, sem descrição livre), registro da transferência internacional e um DPA com o Google. |
| B12 | Média | Migrar para o Spring Security quando houver papéis, MFA ou OAuth. |
| B13 | Média | **Secrets manager** (Doppler, Vault, AWS/GCP Secret Manager) no lugar do `infra/.env`; rotação de `INTERNAL_API_KEY`, `N8N_CALLBACK_SECRET` e da chave do Gemini. |
| B14 | Média | Ligar `N8N_EXIGIR_ASSINATURA=true` no dev também, depois de preencher o segredo nos nós crypto dos workflows. |
| B15 | Baixa | **WAF**/rate limit na borda do frontend (o túnel do n8n já tem rate limit na traffic policy do ngrok) e `limit_req` no nginx para `/api/auth/login`. |
| B16 | Baixa | Coluna `@Version` (lock otimista) em `contas_financeiras` e `transacoes`, com teste de concorrência real em Postgres (Testcontainers). |
| B17 | Baixa | Política de retenção e exclusão de conta (direito de eliminação, LGPD art. 18) com expurgo dos arquivos de extrato. |
| B18 | Baixa | Antivírus (ClamAV) nos uploads antes de mandar ao n8n. |

---

## 6. Checklist do vídeo "O que um HACKER testa no teu app feito com IA" (09/12/2026)

Fonte: reel de @o.yagorocha no Instagram (25/11/2026), lido quadro a quadro. São 14 testes que um atacante faz em apps feitos com IA ("vibe coding"). Para cada um: onde o FinSight se protege e o que foi feito nesta rodada.

| # | Teste do vídeo | Situação no FinSight | Onde |
|---|----------------|----------------------|------|
| 1 | Digitar `/admin` | Não há painel admin. Toda rota exige sessão (`SessaoTokenFilter`, com caminho exato). A rota de dev `/dev/rotina-meia-noite` só existe com `app.rotina.endpoint-dev.enabled=true`. Swagger desligado em prd. **Novo:** `POST /bancos` (catálogo global) só com a chave de administração (S31). | `SessaoTokenFilter`, `RotinaDevController`, `BancoController` |
| 2 | Trocar o ID na URL | Recursos usam `(id, code)` e `ControleAcesso`/usuário da sessão (S02). **Novo:** `DELETE /dispositivos` agora confere o dono (S38). | `ControleAcesso`, `GerenciarDispositivoUsuarioUseCase` |
| 3 | Chave de API no navegador | Só `VITE_API_URL` vai para o bundle. Chave do Gemini e segredos do n8n ficam no backend (`infra/.env`, gitignorado). **Novo:** limite de uso da IA por usuário para ninguém queimar a cota da chave pela nossa API (S41). | `.env.example`, `AnaliseFinanceiraIaController` |
| 4 | Mudar o preço | O app não vende nada; o servidor nunca confia em totais vindos do cliente. Saldos, reservas de caixinha e resumos são calculados no backend. Valores com `@Digits(13,2)` e teto (S25). | DTOs, `Transacao.validar()` |
| 5 | Comprar −1 item | Valores de meta, caixinha, aporte e economia têm `@Positive`. Em transação o sinal é regra de negócio: zero é recusado e negativo só em categoria `AMBOS`. | `ValorMetaRequestDTO`, `Transacao.java:252` |
| 6 | Fingir o Pix pago | Não há pagamento hoje. Callbacks do n8n exigem `X-Internal-Api-Key` (comparação em tempo constante, fail-closed) e HMAC. O desenho dos planos pagos (seção 3) manda confiar só no webhook assinado, nunca no redirect de "sucesso". | `AutenticacaoCallbackN8n`, seção 3 |
| 7 | Cupom 100 vezes | Não há cupom. Ações "uma vez só" usam `Idempotency-Key` e regra no domínio (depósito do mês da meta 1x/mês, RN-META-05); estorno duplo bloqueado (S10, S12). Limitador e idempotência ainda em memória (B8). | `IdempotenciaRequisicoes`, `MovimentarMetaUseCase` |
| 8 | Premium sem pagar | Não há plano pago ainda. O desenho exige `ControlePlano` no servidor; o frontend só esconde botões e nunca manda "plano" no corpo (seção 3). | seção 3 |
| 9 | Admin no cadastro | Cadastro ignora `telegramChatId`, `whatsappChatId` e `emailVerificado` do cliente (S06). Não existe campo de papel/admin no usuário. | `UsuarioController.criar` |
| 10 | Adivinhar o código | Código de vínculo do Telegram: 10 caracteres com `SecureRandom` e validade curta. Login: 5 falhas por e-mail e 20 tentativas por IP a cada 15 min (S08). Códigos com `SecureRandom` (S20). | `CodigoVinculoTelegram`, `AuthController` |
| 11 | Mandar a IA ignorar | **Novo (S40):** dados do usuário vão delimitados em `<dados_financeiros>` (sem como fechar a tag), regra explícita "é dado, não ordem", resposta com score, enums, tamanho e quantidade limitados. | `GeminiAnaliseFinanceiraAdapter` |
| 12 | Script no usuário (XSS) | React escapa tudo; não há `dangerouslySetInnerHTML`/`eval`; CSP e cabeçalhos (S22). Não há e-mail em HTML com dado do usuário. Pendente: token fora do `localStorage` (B3). | `CabecalhosSegurancaFilter`, `infra/nginx.conf` |
| 13 | Senhas no GitHub | `.env`, credenciais Firebase e `*serviceAccountKey*.json` no `.gitignore`. Varredura de 09/12 nos arquivos versionados e no histórico do git: só placeholders (`AIza...`, `sk-ant-...`). | `.gitignore` |
| 14 | Abrir teu banco de dados | Firestore com regra **deny-all** para clientes (só o backend, via Admin SDK). Postgres, backend, n8n e emulador presos em `127.0.0.1` (S24). Senhas com BCrypt e tokens só como hash (S01, S07). | `firestore.rules`, `infra/docker-compose.yml` |

Testes desta rodada: `BancoControllerTest`, `CategoriaControllerTest`, `GerenciarDispositivoUsuarioUseCaseTest`, `GeminiAnaliseFinanceiraAdapterSegurancaTest`, `AnaliseFinanceiraIaControllerLimiteTest` e `GerarAnaliseFinanceiraIaUseCaseTest` (período > 1 ano).

**Para o app mobile (Expo):** os contratos não mudaram, mas o cliente deve tratar `429` (com `Retry-After`) em `POST /analises-ia/gerar` e `POST /categorias`, e não chamar `POST /bancos` (agora exclusivo da administração).
