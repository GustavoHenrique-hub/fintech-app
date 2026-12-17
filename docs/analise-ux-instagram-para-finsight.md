# Por que o Instagram não precisa de tutorial, e o que o FinSight pode copiar

Objetivo: entender por que alguém instala o Instagram e já sabe usar, e aplicar
os mesmos princípios para que o FinSight também dispense explicação.

Análise de 07/12/2026.

---

## 0. De onde vieram as informações

- `instagram.com` sem login: a página pública é **só a tela de entrada** (título,
  campos, botão "Log in", "Create new account"). O feed, o app e o cadastro ficam
  atrás da conta. Não fiz login, então não vi as telas internas diretamente.
- O que acontece depois do login veio de fontes públicas:

| Fonte | O que traz |
|---|---|
| [Central de ajuda: Navigating the App](https://help.instagram.com/739823696120882) | As áreas oficiais do app: Home, Search & Explore, Camera, Activity, Profile |
| [Meta: Reels-first na Índia (set/2025)](https://about.fb.com/news/2025/09/in-india-instagram-debuts-a-reels-first-experience-for-its-mobile-app/), [The Verge](https://www.theverge.com/news/790255/instagram-test-reels-home-tab), [Engadget](https://www.engadget.com/social-media/instagram-tests-new-layout-that-puts-the-spotlight-on-reels-and-dms-215407062.html), post do Adam Mosseri no Threads | Reorganização das abas em 2025, em torno do que as pessoas mais usam |
| [UXCam: 16 App Onboarding Examples (2026)](https://uxcam.com/blog/10-apps-with-great-user-onboarding/) | O cadastro atual: uma pergunta por tela |
| [Mobbin](https://mobbin.com/explore/flows/adf3ccc2-8505-4a7b-9193-67065f09bc1e) e [Page Flows](https://pageflows.com/post/ios/onboarding/instagram/) | Fluxo gravado de criação de conta |
| [First Run UX: Instagram](https://first-run-ux.kryshiggins.com/instagram-ios-app-first-time-user-experience-the/) | Primeira experiência: sem tour, dicas no próprio lugar, estados vazios que ensinam |
| [Brian Lovin: App Dissection](https://brianlovin.com/app-dissection/instagram-ios) | Microinterações e detalhes de toque |
| [Inverse Studio (Medium)](https://inversehq.medium.com/instagram-nailed-its-ui-ux-here-s-how-83c8ae08c122) | Heurísticas de usabilidade aplicadas ao app |

Parte das fontes é antiga (2015 e 2016). Usei só os princípios que continuam
valendo hoje.

---

## 1. Por que o Instagram dispensa tutorial

### 1.1 Ele não ensina nada novo, usa o que a pessoa já sabe

A UXCam resume assim: o Instagram não se explica porque quase todo mundo já sabe
para que ele serve antes de instalar. Fotos, feed rolando para baixo, coração
para curtir e lápis para editar são convenções que a pessoa trouxe de outros
apps, da TV e do papel.

> **Lição:** a simplicidade vem mais de **não inventar** do que de enfeitar.
> Cada padrão novo é uma coisa a mais para aprender.

### 1.2 Uma ação principal, sempre no mesmo lugar

Desde a primeira versão, o botão de publicar fica no centro da barra inferior,
onde o polegar descansa. Tudo no app puxa para essa ação: os estados vazios
dizem "compartilhe sua primeira foto" e mostram o botão.

### 1.3 Navegação rasa e fixa

- Cinco abas na barra inferior, sempre visíveis. Ícone + estado ativo preenchido.
  A barra **nunca some**; a de cima some quando você rola, para dar espaço ao
  conteúdo.
- Em 2025 a Meta reorganizou as abas pela **frequência de uso**: as duas coisas
  mais usadas (Reels e mensagens) ficaram nas primeiras posições. Isso foi
  oferecido como opção, com como voltar atrás, porque mudar a navegação de quem já
  aprendeu custa caro.
- Nada importante fica a mais de dois toques da tela inicial.

### 1.4 Cadastro: uma pergunta por tela

São cerca de oito telas, mas cada uma tem **um campo e um botão grande**. A UXCam
explica o porquê: a memória de trabalho segura em torno de quatro coisas por vez
([Cowan, 2001](https://doi.org/10.1017/S0140525X01003922)). Uma tela com um campo
é uma decisão; um formulário longo são várias ao mesmo tempo.

Detalhes que reduzem esforço:
- O nome de usuário já vem **sugerido**, com o ✓ verde de disponível
  (validação em tempo real).
- O que não é obrigatório (foto de perfil, telefone) tem **"Pular"** embaixo do botão.
- O que parece estranho de pedir (data de nascimento) tem um link
  **"Por que preciso informar?"** na própria tela.
- A permissão da câmera é pedida **na hora em que você vai usar a câmera**, não
  na instalação. Assim a pessoa entende por que precisa dar a permissão.

### 1.5 Ensina no lugar, na hora, uma vez

Não há tour de boas-vindas. O ensino acontece de três jeitos:
- **Estados vazios que ensinam:** uma tela sem conteúdo diz para que ela serve e
  mostra o botão que a preenche.
- **Dicas no próprio lugar, que somem com o tempo:** o "toque no vídeo para ouvir
  o som" começou como texto e virou só um ícone de alto-falante. Ao tentar tocar no
  botão de gravar, um balão explica que é para segurar.
- **Sugestões no lugar do vazio:** um feed vazio vira "contas sugeridas". O
  próprio estudo do First Run UX critica a única tela vazia sem sugestão.

### 1.6 Resposta imediata a cada toque

Botões que "afundam" ao tocar, o coração que pulsa e animações curtas. Quando uma
foto não sobe, o app diz o porquê (sem internet) e oferece tentar de novo. A
pessoa nunca fica em dúvida se o toque funcionou.

### 1.7 Consistência obsessiva

Uma cor para ação (o azul dos botões "Seguir" e dos links), o mesmo ícone sempre
com o mesmo significado, e o mesmo comportamento de botão no app inteiro.

### 1.8 O que **não** copiar

- **Gestos escondidos** (toque duplo para curtir, segurar para responder). O
  Instagram pode usar porque milhões de pessoas ensinam umas às outras. Um app
  novo não tem isso: todo gesto precisa de um botão visível equivalente.
- **Exigir cadastro antes de mostrar valor.** O próprio estudo de first run aponta
  isso como defeito.
- **Padrões de vício** (feed infinito, notificações agressivas). Um app de
  finanças ganha confiança fazendo o contrário.
- **Pular explicações porque o app é famoso.** A UXCam lembra que dispensar o tour
  só funciona porque todo mundo já conhece o Instagram. O FinSight ainda não tem
  isso, então precisa de mais dicas no próprio lugar, não de um tutorial.

---

## 2. Como o FinSight está hoje

| Princípio | Situação atual | Avaliação |
|---|---|---|
| Ação principal no centro | `BottomNav`: botão **"+"** no centro, alvos ≥ 56 px, `active:scale-95` | ✅ Já segue |
| Navegação rasa e fixa | Celular: Início, Análises, Transações, Perfil e o "+". **Extratos** e **Estornos** não têm aba: no celular abrem por botões dentro de Transações (o de upload e o de estorno) ou pela busca, e a aba Transações fica acesa (`abaAtiva`). Desktop: 6 itens na `SideNav`. | ⚠️ Duas telas que só se acham passando por outra |
| Rótulos na língua do usuário | "Estornos" vira uma tela inteira. Para quem não é do ramo, estorno é algo que se faz **em** uma transação, não um lugar para ir. "Extratos" também é um substantivo, enquanto o que a pessoa quer fazer é "importar extrato". | ⚠️ Linguagem de sistema |
| Cadastro curto | 3 passos, mas o **passo 1 tem 4 campos** (nome, e-mail, telefone opcional e data de nascimento), seguido de senha + confirmação e depois banco. Há indicador de passos e "Já tem uma conta? Entrar". | ⚠️ Mais campos por tela do que o necessário |
| Pedir na hora certa | O telefone é pedido no cadastro, com a ajuda "usado para o bot do WhatsApp", mas só serve quando a pessoa ativa o WhatsApp. | ⚠️ Pedido antes da hora |
| Estados vazios que ensinam | A Visão geral vazia já tem **"Nada por aqui ainda" + botão Nova transação**. Transações vazia tem texto e ação. **Extratos vazia diz "escolha um arquivo acima", mas não tem botão.** | ✅ Bom, com uma lacuna |
| Primeira experiência | A tela "Conta criada!" leva direto à Visão geral, que fica vazia. Não há um "próximo passo" claro além do botão no estado vazio. | ⚠️ Falta um caminho guiado no próprio lugar |
| Erros que explicam | O bot do Telegram respondia "**recusado como duplicado**" para **qualquer** falha. Visto na sessão de 05/12: era falta de `usuarioId`, não duplicidade. | ❌ Mensagem enganosa |
| Consistência | Fonte única de rótulos e ícones em `navegacao.ts` (TopBar, SideNav e BottomNav nunca divergem). | ✅ Muito bom |

---

## 3. Recomendações para o FinSight

Ordenadas por impacto dividido por esforço.

### 🟢 Rápidas (horas): ✅ implementadas em 07/12/2026

O que mudou em cada uma:
- **1.** O "+" e o "Lançar" (desktop) abrem o `NovoLancamentoModal`. A opção do
  bot abre o Perfil já rolado até Integrações.
- **2.** O estado vazio de Extratos ganhou o botão "Importar meu primeiro extrato".
- **3.** Os workflows 03 e 04 escolhem a mensagem de erro pela causa real:
  duplicado, sem banco vinculado, arquivo acima de 10 MB, formato ilegível ou erro
  do servidor.
- **4.** Rótulos trocados por verbos: "Lançar", "Importar extrato", "Estornar" e
  "Para revisar".

1. **O "+" vira a porta de entrada de tudo que se cria.** Hoje ele abre "Nova
   transação". Ele deve abrir uma folha com três opções grandes, em verbos:
   - **Registrar gasto ou receita**
   - **Importar extrato** (PDF, foto, CSV)
   - **Enviar pelo Telegram/WhatsApp** (mostra o bot e o vínculo)

   É o equivalente ao botão central de publicar do Instagram: a ação principal
   do app tem um lugar só, sempre visível.

2. **Botão no estado vazio de Extratos.** Trocar "Escolha um arquivo acima" por
   um botão **"Importar meu primeiro extrato"** no próprio estado vazio.

3. **Mensagens de erro do bot dizem a causa real.** Separar "duplicado" (409) de
   "não consegui ler" e de "erro nosso, tente de novo". Uma mensagem que mente
   ensina errado.

4. **Rótulos em verbo onde há ação.** Por exemplo: "Importar extrato" no lugar
   de "Extratos" nos botões, e "Revisar 10 lançamentos" no lugar de um status
   técnico.

### 🟡 Médias (1 a 2 dias)

5. **Estorno sai da navegação e vira ação na transação.** O
   `EstornarTransacaoModal` já existe. Basta deixar "Estornar" no detalhe da
   transação e tirar "Estornos" da `SideNav` e da busca. Uma tela a menos para
   aprender.

6. **Extratos vira um filtro de Transações** ("Pendentes de revisão", com um
   contador na aba). Assim a navegação do celular, que já tem 4 abas, cobre 100%
   das telas, sem nada escondido.

7. **Cadastro mais leve:**
   - Passo 1 só com **nome e e-mail**.
   - **Telefone** sai do cadastro e é pedido ao ativar o WhatsApp, no
     `WhatsappVinculoModal`, que já tem o "editar telefone".
   - **Data de nascimento**: se não for necessária para nenhuma regra, torná-la
     opcional (como foi feito com o CPF) ou pedir depois. Se continuar, colocar um
     link "Por que pedimos isso?".
   - Vincular banco continua opcional, com **"Pular"** visível.

8. **Primeiros passos dentro da Visão geral, não um tutorial.** Para uma conta
   nova, mostrar um cartão com 3 itens que somem conforme são feitos:
   1. Vincular um banco
   2. Importar o primeiro extrato, ou registrar um gasto
   3. Revisar os lançamentos

   É a "sugestão no lugar do vazio" do Instagram: a pessoa nunca cai numa tela
   sem saber o que fazer, e ninguém precisa explicar nada.

### 🔵 Maiores (planejar)

9. **Dicas de primeira vez que somem.** Exemplo: na primeira revisão de extrato,
   um balão curto ("Toque na categoria para corrigir. Confirme quando estiver
   certo."), guardado como visto no `localStorage` ou no perfil e **nunca mais
   mostrado**. O mesmo mecanismo serve para qualquer funcionalidade nova.

10. **Modo demonstração antes do cadastro.** A pasta `src/mocks/` já tem um
    usuário e transações de exemplo. Um botão "Ver como funciona" na tela de login
    abriria o app com esses dados, sem conta. Isso resolve o defeito que o
    Instagram tem (cadastro antes de mostrar valor). Em finanças, mostrar o
    resultado antes de pedir dados constrói confiança.

11. **Barra de cima que some ao rolar** nas listas longas (Transações), como no
    Instagram. A barra inferior continua fixa.

---

## 4. Como saber se ficou "simples a ponto de não precisar explicar"

Não dá para saber olhando: é preciso testar com pessoas.

- **Teste com 5 pessoas que nunca viram o app.** Pelo Nielsen Norman Group, 5
  pessoas já revelam a maioria dos problemas de usabilidade. Peça tarefas
  **sem dizer onde clicar**:
  1. "Crie sua conta."
  2. "Coloque seu extrato do mês no app."
  3. "Corrija a categoria de um gasto."
  4. "Desfaça uma compra que foi estornada."

  Anote **onde a pessoa hesita**. Cada hesitação é uma tela a simplificar.
- **Métrica de produto:** o tempo entre o cadastro e o **primeiro extrato
  revisado**. É o "momento de valor" do FinSight, o equivalente à primeira foto
  publicada no Instagram.
- **Regra para cada tela nova:** se ela precisa de uma dica para ser entendida,
  primeiro tente mudar a tela. A dica é o último recurso, não o primeiro.
