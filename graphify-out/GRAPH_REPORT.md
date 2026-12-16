# Graph Report - fintech-app  (2026-12-03)

## Corpus Check
- 475 files · ~135,813 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: (none) 5, .css 5, .cmd 2)

## Summary
- 439 nodes · 843 edges · 26 communities (9 shown, 17 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c78e6ce3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Usuario
- ProfileScreen.jsx
- WhatsappUsuarioController.java
- ContaInvestimento
- Categoria
- 💸 FinTech App
- BuscarUsuarioPorWhatsappUseCaseTest.java
- script.js
- SaldoInsuficienteException
- CLAUDE.md
- Bots de Telegram e WhatsApp × N8N: diagnóstico e configuração
- SessaoTokenFilter.java
- BeanConfig
- CadastroPage.jsx
- EditarContatoModal.jsx
- input-telefone.jsx
- ContaCorrente

## God Nodes (most connected - your core abstractions)
1. `BeanConfig` - 53 edges
2. `Usuario` - 19 edges
3. `ContaBancaria` - 18 edges
4. `BuscarUsuarioPorWhatsappUseCase` - 16 edges
5. `BuscarUsuarioPorWhatsappUseCaseTest` - 14 edges
6. `Transacao` - 14 edges
7. `ContaInvestimento` - 11 edges
8. `💸 FinTech App` - 10 edges
9. `SessaoTokenFilter` - 9 edges
10. `TipoTransacao` - 9 edges

## Surprising Connections (you probably didn't know these)
- `EditarContatoModal()` --calls--> `telefoneValido()`  [EXTRACTED]
  frontend/fintech_app/src/components/finsight/EditarContatoModal.jsx → frontend/fintech_app/src/lib/telefone.js
- `ProfileScreen()` --calls--> `EditarContatoModal()`  [EXTRACTED]
  frontend/fintech_app/src/components/finsight/screens/ProfileScreen.jsx → frontend/fintech_app/src/components/finsight/EditarContatoModal.jsx
- `ProfileScreen()` --calls--> `useConsentimentos()`  [EXTRACTED]
  frontend/fintech_app/src/components/finsight/screens/ProfileScreen.jsx → frontend/fintech_app/src/hooks/use-consentimentos.js
- `ProfileScreen()` --calls--> `formatarTelefone()`  [EXTRACTED]
  frontend/fintech_app/src/components/finsight/screens/ProfileScreen.jsx → frontend/fintech_app/src/lib/telefone.js
- `CadastroPage()` --calls--> `InputTelefone`  [EXTRACTED]
  frontend/fintech_app/src/pages/auth/CadastroPage.jsx → frontend/fintech_app/src/components/ui/input-telefone.jsx

## Import Cycles
- None detected.

## Communities (26 total, 17 thin omitted)

### Community 0 - "Usuario"
Cohesion: 0.06
Nodes (10): ContaBancaria, Main, TipoTransacao, DEPOSITO, RENDIMENTO, SAQUE, TRANSFERENCIA_ENVIADA, TRANSFERENCIA_RECEBIDA (+2 more)

### Community 1 - "ProfileScreen.jsx"
Cohesion: 0.08
Nodes (5): ProfileScreen(), Row(), Toggle(), WhatsappVinculoModal(), consentimentoAtivo()

### Community 4 - "Categoria"
Cohesion: 0.22
Nodes (4): Categoria, TipoCategoria, GASTO, RECEITA

### Community 5 - "💸 FinTech App"
Cohesion: 0.15
Nodes (12): 🌿 Estratégia de branches, 📁 Estrutura do repositório, 💸 FinTech App, 🔑 Onde ficam as chaves e segredos, Opção A — tudo em Docker (recomendado), Opção B — rodar na máquina, ⚙ Pré-requisitos, 🧪 Rodar os testes (+4 more)

### Community 6 - "BuscarUsuarioPorWhatsappUseCaseTest.java"
Cohesion: 0.09
Nodes (4): BuscarUsuarioPorWhatsappUseCase, Resultado, ConsentimentoBotTelegram, BuscarUsuarioPorWhatsappUseCaseTest

### Community 7 - "script.js"
Cohesion: 0.28
Nodes (5): pathFromPoints(), points, renderIcons(), setupBalanceChart(), setupToggleSaldo()

### Community 11 - "Bots de Telegram e WhatsApp × N8N: diagnóstico e configuração"
Cohesion: 0.10
Nodes (19): 1. Diagnóstico (03/12/2026), 2. Pré-requisito comum: expor o n8n em HTTPS, 3.1 Criar o bot (BotFather), 3.2 Backend: username do bot, 3.3 n8n: credencial e workflow, 3.4 Vincular uma conta (chat id), 3. Telegram, 4.1 Caminho A: Evolution API (+11 more)

### Community 22 - "CadastroPage.jsx"
Cohesion: 0.10
Nodes (8): telefoneValido(), BancoLogo(), CadastroPage(), inputClass(), InputField(), StepIndicator(), STEPS, TIPOS_CONTA

### Community 24 - "input-telefone.jsx"
Cohesion: 0.18
Nodes (11): EditarContatoModal(), touched(), valorInicial(), InputTelefone, MASCARA_BR, mascaraGenerica(), BRASIL, formatarTelefone() (+3 more)

## Knowledge Gaps
- **7 isolated node(s):** `DEPOSITO`, `RENDIMENTO`, `SAQUE`, `TRANSFERENCIA_ENVIADA`, `TRANSFERENCIA_RECEBIDA` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 142 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Usuario` connect `Usuario` to `ContaCorrente`, `WhatsappUsuarioController.java`, `ContaInvestimento`?**
  _High betweenness centrality (0.184) - this node is a cross-community bridge._
- **What connects `DEPOSITO`, `RENDIMENTO`, `SAQUE` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Usuario` be split into smaller, more focused modules?**
  _Cohesion score 0.05939716312056738 - nodes in this community are weakly interconnected._
- **Why does `ContaBancaria` connect `Usuario` to `ContaCorrente`, `ContaInvestimento`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Should `ProfileScreen.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.082010582010582 - nodes in this community are weakly interconnected._
- **Why does `BuscarUsuarioPorWhatsappUseCase` connect `BuscarUsuarioPorWhatsappUseCaseTest.java` to `BeanConfig.java`, `WhatsappUsuarioController.java`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Should `ContaInvestimento` be split into smaller, more focused modules?**
  _Cohesion score 0.12681159420289856 - nodes in this community are weakly interconnected._