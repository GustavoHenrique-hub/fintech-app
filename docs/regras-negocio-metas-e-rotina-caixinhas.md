# Regras de negócio — Metas, origem das transações e rotina da meia-noite

> Status: **implementado em 07/12/2026** (backend, frontend e rotina). O que ficou diferente
> do texto abaixo está na seção 7.
> Divisão do trabalho: as regras de domínio, o ledger e a rotina ficam no backend;
> **o disparo das notificações (no app e por e-mail, via Firebase) fica com o Antigravity**,
> a partir do contrato descrito na seção 5.

---

## 0. Decisões que precisam ser tomadas antes de implementar

Hoje a caixinha de orçamento **não move dinheiro**. Ela só reserva, no "Sobra para você",
o que ainda falta gastar na categoria (`CaixinhaOrcamento`, `CalculadoraCaixinhas`). O
gasto de verdade entra por lançamento manual ou extrato importado. Por isso três pontos
mudam a natureza do que já existe:

| # | Decisão | Recomendação |
|---|---------|--------------|
| D1 | A rotina da meia-noite vale para **metas**, para **caixinhas de orçamento**, ou para as duas? | Para as duas, mas com regras diferentes. Na meta ela **deposita** o valor do mês. Na caixinha ela **lança o gasto fixo**, e só nas caixinhas marcadas como gasto fixo (RN-CX-01). |
| D2 | Caixinha de "Mercado" (gasto variável) deve ser debitada automaticamente? | **Não.** Debitar o que "falta" de um limite variável cria um gasto que não aconteceu. **Decidido (07/12/2026):** a categoria ganha o campo `natureza` (`FIXO` ou `VARIAVEL`) e só caixinha de categoria `FIXO` pode ter débito automático (RN-CAT-01 e RN-CX-01). Mercado continua disponível como caixinha de limite. |
| D3 | Lançamento automático + extrato importado = gasto em dobro? | Sim, se não houver conciliação. RN-CX-05 resolve. |
| D4 | O dinheiro da meta sai do "Saldo atual" da conta? | **Sim.** O valor depositado sai de `saldoAtual` e passa a ser saldo da meta, como já acontece com `saldoEconomias`. Caso contrário, o usuário gasta duas vezes o mesmo dinheiro. |
| D5 | O usuário marca o check do mês ou o sistema deposita sozinho? | **Os dois.** O usuário pode marcar antes do dia. Se chegar o dia do depósito sem marcação, a rotina deposita e marca o card como "automático". |

O restante do documento assume as recomendações acima.

---

## 1. Metas (novo agregado `Meta`)

Meta **não usa categoria**: ela é uma transferência do saldo da conta para um objetivo, não
um gasto.

### 1.1 Cadastro

- **RN-META-01 — Campos obrigatórios:** nome (3 a 60 caracteres), valor-alvo (> 0 e ≤
  `Transacao.VALOR_MAXIMO`), valor mensal (> 0 e ≤ valor-alvo), conta vinculada e dia do
  depósito (1 a 28). Ícone e cor são opcionais. A data-limite também é opcional.
- **RN-META-02 — Dia do depósito limitado a 28:** assim todo mês tem o dia, sem regra
  especial para fevereiro. Se o produto quiser "último dia do mês", vira uma opção à parte.
- **RN-META-03 — Conta vinculada:** a conta precisa ser do usuário, estar ativa e sem
  `deletedAt`. Reaproveitar `RegrasCaixinha.exigirContaDoUsuario`, que devolve 404 para
  conta alheia.
- **RN-META-04 — Nome único:** não pode haver duas metas **ativas** com o mesmo nome para o
  mesmo usuário (sem diferenciar maiúsculas e minúsculas).
- **RN-META-05 — Limite por usuário:** no máximo 20 metas ativas. Evita abuso e mantém a
  seção legível.
- **RN-META-06 — Início:** a meta começa na competência (mês/ano) da criação. Se o dia do
  depósito daquele mês já passou, o primeiro mês fica **PENDENTE** para marcação manual e
  não é depositado automaticamente (o usuário acabou de criar a meta, não deve ser
  surpreendido por um débito).
- **RN-META-07 — Data-limite e aviso de ritmo:** quando há data-limite, o sistema calcula
  `mesesNecessarios = ceil((alvo − guardado) / valorMensal)`. Se a projeção passar da data,
  o card mostra: "No ritmo atual você chega em *mês/ano*. Para chegar até *data*, guarde
  *R$ X* por mês". Isso é só um aviso e não bloqueia nada.

### 1.2 Estados da meta

`ATIVA → PAUSADA → ATIVA`, `ATIVA → CONCLUIDA`, `ATIVA | PAUSADA | CONCLUIDA → ENCERRADA`.

- **RN-META-08 — Concluída:** quando `guardado ≥ alvo`, a meta vira CONCLUIDA, o card mostra
  o troféu e o check mensal some. A notificação `META_CONCLUIDA` é gerada.
- **RN-META-09 — Pausada:** a rotina não deposita e os meses pausados aparecem como
  "Pausado", não como "Pulado". O saldo guardado continua na meta.
- **RN-META-10 — Encerrar:** se a meta tiver saldo, o usuário escolhe para qual conta ativa
  dele o dinheiro volta (o padrão é a conta vinculada). Isso gera um resgate total
  (RN-TRX-02). Não existe excluir meta com saldo. A exclusão é lógica e o histórico fica.
- **RN-META-11 — "Usei o dinheiro":** ao concluir a meta (comprou o carro), o resgate devolve
  o valor para a conta e o usuário lança a compra como gasto normal. A meta não vira gasto
  sozinha, porque a compra pode ter valor diferente do guardado.

### 1.3 Edição

- **RN-META-12:** mudar o valor mensal ou o dia do depósito vale a partir do **próximo** mês
  ainda não depositado. Meses já depositados não mudam.
- **RN-META-13:** mudar a conta vinculada só afeta depósitos futuros. Cada movimento guarda
  a própria conta (RN-TRX-04), então revogações antigas continuam voltando para a conta de
  onde o dinheiro saiu.
- **RN-META-14:** o valor-alvo pode ser reduzido. Se ficar ≤ guardado, a meta vira
  CONCLUIDA e o excedente continua na meta até o usuário resgatar.

### 1.4 O card e o check do mês

Na tela inicial, a seção **Metas** fica entre "Caixinhas do mês" e "Evolução do saldo".
Cada meta é um card com nome, ícone, barra de progresso (`guardado / alvo`), previsão de
conclusão e o **check do mês corrente**.

Estados do check por competência (`MetaCompetencia`):

| Estado | Visual | Como chega |
|--------|--------|------------|
| PENDENTE | caixa vazia | início do mês |
| DEPOSITADO | ✔ | clique do usuário |
| DEPOSITADO_AUTO | ✔ + selo "automático" | rotina da meia-noite |
| ATRASADO | caixa vazia + alerta | dia passou e o saldo não bastou |
| REVOGADO | ✔ riscado | revogação com justificativa |
| PULADO | traço | mês terminou sem depósito |
| PAUSADO | cinza | meta pausada naquele mês |

Ao abrir o card, uma faixa com os meses mostra o histórico desses estados.

- **RN-META-15 — Um depósito por mês:** cada meta tem no máximo **um depósito válido por
  competência**. No banco: índice único em `(meta_id, competencia)` para movimentos do tipo
  depósito ainda não revogados. Clique duplo ou requisição repetida não deposita duas vezes
  (exigir `Idempotency-Key` no POST e controle de versão na meta).
- **RN-META-16 — Só o mês corrente é marcável.** Meses passados não podem ser marcados
  retroativamente (senão o histórico de "constância" perde sentido). Para pôr dinheiro
  extra, existe o aporte avulso (RN-META-20).
- **RN-META-17 — Valor do depósito:** é o valor mensal vigente. Se faltar menos que isso
  para o alvo, deposita só o que falta. A meta nunca passa do alvo por depósito mensal.
- **RN-META-18 — Saldo:** o depósito exige `saldoAtual` da conta vinculada ≥ valor (bloqueio).
  Se o valor for maior que o "Sobra para você" da conta, o app **avisa** que vai invadir o
  dinheiro das caixinhas, mas deixa seguir se o usuário confirmar.
- **RN-META-19 — Revogar o mês:**
  - exige justificativa de 10 a 280 caracteres, gravada no movimento e na auditoria;
  - devolve o valor exato daquele depósito para a **conta de onde ele saiu**. Se essa conta
    estiver inativa, o usuário escolhe outra conta ativa dele;
  - vale para qualquer mês já depositado, mas o mês revogado só pode ser marcado de novo se
    for o mês corrente;
  - limite de 3 revogações por meta por mês corrente, para o check não virar gangorra;
  - se a meta estava CONCLUIDA e a revogação deixa `guardado < alvo`, ela volta para ATIVA.
- **RN-META-20 — Aporte e resgate avulsos (sugestão):** fora do check mensal, o usuário pode
  pôr um valor extra (aporte) ou retirar parte do saldo (resgate parcial com justificativa).
  Nenhum dos dois altera o estado do check do mês. Isso cobre o 13º salário e as emergências
  sem distorcer o histórico mensal.

---

## 2. Transações geradas por metas e caixinhas

Hoje a origem da transação (`OrigemTransacao`) diz por qual **canal** ela entrou: `manual`,
`pdf`, `api` ou `importado`. Ela não diz se a transação foi gerada por uma meta ou por uma
caixinha. A proposta separa as duas coisas.

- **RN-TRX-01 — Todo movimento vira transação:** depósito, revogação, aporte, resgate e
  encerramento de meta, além do débito automático de caixinha, geram uma linha em
  `transacoes`. Nenhum desses movimentos altera saldo sem a transação correspondente, e os
  dois são gravados na mesma transação de banco.
- **RN-TRX-02 — Novo campo `vinculo`** (enum), sem mexer no significado de `origem`:

  | `vinculo` | Direção | Selo na lista | Entra em receitas/gastos? |
  |-----------|---------|---------------|---------------------------|
  | `NENHUM` | — | — | sim (comportamento atual) |
  | `META_DEPOSITO` | conta → meta | "Meta · *Carro* ↑" | **não** |
  | `META_RETIRADA` | meta → conta | "Meta · *Carro* ↓ revogado" | **não** |
  | `CAIXINHA_DEBITO_AUTO` | saída da conta | "Caixinha · *Assinaturas* · automático" | **sim**, é gasto real |

  Junto com o `vinculo`, guardar `metaId` + `metaCode` ou `caixinhaId` + `caixinhaCode`, e
  `competencia`. A `origem` passa a aceitar o valor novo `sistema` para o que a rotina criar
  (o depósito por clique continua `manual`).
- **RN-TRX-03 — Transferência não é receita nem gasto:** linhas `META_*` ficam fora do resumo
  do período, do consumo das caixinhas (`CalculadoraCaixinhas`), da classificação por IA e
  do aprendizado de categoria. Elas aparecem na lista de transações e no extrato da conta.
  É a mesma lógica que hoje mantém `MovimentacaoEconomia` fora de `BuscarResumoPeriodoUseCase`.
- **RN-TRX-04 — Rastreio da conta:** cada movimento de meta grava `contaId` e `contaCode`. A
  revogação aponta para o depósito original (reaproveitar o padrão de
  `transacaoEstornadaId`). O depósito não é apagado: as duas linhas ficam visíveis.
- **RN-TRX-05 — Imutável pela tela de transações:** linhas com `vinculo ≠ NENHUM` não podem
  ser editadas, estornadas, canceladas nem ter a revisão desfeita pela tela de transações.
  A ação é sempre feita na meta ou na caixinha, que então gera a linha nova. A API responde
  409 com a mensagem "Esta transação pertence à meta X; revogue por lá".
- **RN-TRX-06 — Filtro:** a tela de transações ganha o filtro "Origem: Metas / Caixinhas
  automáticas / Demais".

---

## 3. Caixinhas de orçamento: débito automático do gasto fixo

- **RN-CAT-01 — Natureza da categoria:** toda categoria de despesa tem `natureza`, `FIXO` ou
  `VARIAVEL`. As categorias padrão vêm classificadas (Assinaturas, Aluguel, Moradia,
  Academia, Internet, Educação e Saúde/plano como `FIXO`; Mercado, Alimentação, Restaurante,
  Transporte, Lazer e Outros como `VARIAVEL`). Categoria de receita não tem natureza.
  Categoria criada pelo usuário responde "Esse gasto se repete com o mesmo valor todo mês?",
  e a resposta define a natureza (o padrão é `VARIAVEL`).
- **RN-CAT-02 — Mudança de natureza:** se uma categoria passar de `FIXO` para `VARIAVEL`, as
  caixinhas dela que tinham débito automático são desligadas e o usuário é avisado na
  resposta da API. Nenhum débito já lançado é desfeito.
- **RN-CX-01 — Opt-in, só em gasto fixo:** a caixinha ganha os campos `debitoAutomatico` e
  `diaDebito` (1 a 28, obrigatório quando o débito está ligado). Só caixinha de categoria
  `FIXO` pode ligar o débito, e a API recusa com 400 nos outros casos. No formulário:
  - categoria fixa: a opção "Lançar automaticamente no dia X se eu não lançar antes" aparece
    já ligada;
  - categoria variável: a opção não aparece, e uma linha explica que gastos variáveis não
    são lançados automaticamente e que a caixinha funciona como limite.

  Só as caixinhas com o débito ligado entram na rotina.
- **RN-CX-02 — "Já foi debitado?":** no dia do débito, a rotina soma os gastos **efetivados**
  do mês naquela conta e categoria, usando o mesmo critério de
  `CalculadoraCaixinhas.isEfetivada`. Se a soma for ≥ valor planejado, não faz nada.
- **RN-CX-03 — Quanto lançar:** se a soma for 0, lança o valor planejado. Se for parcial,
  **não lança** a diferença: notifica "Assinaturas: R$ 80 de R$ 150 lançados. Falta algo?".
  Um pagamento parcial de gasto fixo costuma ser outra coisa (desconto, mudança de plano), e
  completar sozinho criaria um gasto inventado.
- **RN-CX-04 — Pendências contam:** se houver transação PENDENTE_REVISAO que cobriria o
  valor, a rotina não lança e notifica para o usuário revisar.
- **RN-CX-05 — Conciliação com o extrato:** quando um extrato importado trouxer, no mesmo mês,
  conta e categoria, um gasto com valor dentro de ±5% de um débito automático ainda não
  conciliado, a importação **não cria uma linha nova**. Ela marca o débito automático como
  conciliado, ligando-o ao extrato (`extratoId`), e corrige o valor e a data para os do
  banco, ajustando o saldo pela diferença. Se houver dúvida (mais de um candidato), a linha
  importada nasce PENDENTE_REVISAO com a sugestão "Parece ser o débito automático de
  *Assinaturas*".
- **RN-CX-06 — Saldo insuficiente:** gasto fixo é lançado **mesmo que deixe o saldo
  negativo**, porque a despesa existe de qualquer jeito. A notificação avisa o saldo negativo.

---

## 4. Rotina da meia-noite

- **RN-ROT-01 — Horário e fuso:** roda todo dia às 00:00 no fuso `America/Sao_Paulo`,
  o mesmo usado no estorno. Proposta: `@Scheduled(cron = "0 0 0 * * *", zone =
  "America/Sao_Paulo")`. Hoje o projeto não tem nenhum `@Scheduled`, então é preciso
  `@EnableScheduling`.
- **RN-ROT-02 — Execução única:** com mais de uma instância do backend, só uma pode rodar.
  Usar trava distribuída (ShedLock com tabela no Postgres, ou um documento de lock no
  Firestore).
- **RN-ROT-03 — O que processa, em ordem:**
  1. **Virada de mês** (dia 1): meses PENDENTE ou ATRASADO da competência anterior viram
     PULADO (ou PAUSADO), e é gerada a notificação `META_MES_PULADO`;
  2. **Metas:** ATIVA, com dia de depósito ≤ hoje e a competência atual em PENDENTE ou
     ATRASADO. Deposita (RN-META-17). Sem saldo, o mês fica ATRASADO e a rotina tenta de
     novo a cada meia-noite até o fim do mês, notificando só na primeira falha e,
     depois, no máximo a cada 7 dias;
  3. **Caixinhas** com débito automático e dia de débito ≤ hoje, ainda não processadas na
     competência (RN-CX-02 a RN-CX-06).
- **RN-ROT-04 — Recuperação:** o critério "dia ≤ hoje" (e não "dia == hoje") faz com que, se
  o servidor ficar fora do ar, a próxima execução cubra os dias perdidos **dentro do mês**.
  Nunca deposita nem lança em mês já encerrado.
- **RN-ROT-05 — Idempotência:** cada item processado grava `(tipo, itemId, competencia)` em
  uma tabela de execução. Rodar duas vezes no mesmo dia não duplica nada. O índice único de
  RN-META-15 é a segunda barreira.
- **RN-ROT-06 — Isolamento de falhas:** cada meta e cada caixinha é processada em uma
  transação de banco própria. A falha de uma não desfaz nem interrompe as outras.
- **RN-ROT-07 — Auditoria:** cada execução registra início, fim, quantidade de itens
  processados, pulados e com falha, e cada débito gera um evento em `AuditoriaEvento`
  com `origem = sistema` (valor que já existe em `OrigemAuditoria`).
- **RN-ROT-08 — Execução manual:** endpoint administrativo para rodar a rotina de uma data
  específica, só em ambiente de dev, para testes.

---

## 5. Contrato das notificações (para o Antigravity implementar)

O backend **só cria** o registro `Notificacao` (`enviada = false`). O envio pelo app e por
e-mail fica com o Antigravity.

### 5.1 O que falta no modelo atual

- `CanalNotificacao` hoje tem só `whatsapp`, `telegram` e `email`. Para a notificação dentro
  do app, falta o canal `app` (e `push`, se for usar o FCM descrito em
  `docs/estudo-firebase-notificacoes-fcm.md`).
- O Firebase **não envia e-mail** nativamente. Os caminhos possíveis: a extensão "Trigger
  Email from Firestore" (grava um documento na coleção `mail` e a extensão envia por SMTP) ou
  uma Cloud Function chamando um provedor (SendGrid, Resend). A escolha é do Antigravity.
- Para cada evento, o backend cria **uma `Notificacao` por canal** (`app` e `email`), com a
  mesma `chaveDeduplicacao`.

### 5.2 Eventos

| `tipo` | Quando | Título | Mensagem |
|--------|--------|--------|----------|
| `META_DEPOSITO_AUTOMATICO` | a rotina depositou | "Guardamos R$ 500 na meta Carro" | "Você não marcou dezembro até o dia 10, então movemos R$ 500,00 do Bradesco. Faltam R$ 32.000,00." |
| `META_DEPOSITO_SEM_SALDO` | depósito falhou por saldo | "Não deu para guardar na meta Carro" | "O Bradesco não tem R$ 500,00 disponíveis. Tentamos de novo à meia-noite até o fim do mês." |
| `META_MES_PULADO` | virada de mês sem depósito | "Novembro ficou sem depósito na meta Carro" | "Sua nova previsão de conclusão é março de 2028." |
| `META_CONCLUIDA` | `guardado ≥ alvo` | "Meta Carro concluída!" | "Você juntou R$ 40.000,00 em 18 meses." |
| `META_REVOGADA` | o usuário revogou um mês | "Depósito de novembro revogado" | "R$ 500,00 voltaram para o Bradesco. Motivo: *justificativa*." |
| `CAIXINHA_DEBITO_AUTOMATICO` | a rotina lançou um gasto fixo | "Lançamos Assinaturas: R$ 150,00" | "Não encontramos esse gasto em dezembro no Bradesco, então lançamos automaticamente." |
| `CAIXINHA_DEBITO_PARCIAL` | RN-CX-03 | "Assinaturas: falta lançar algo?" | "Encontramos R$ 80,00 de R$ 150,00 em dezembro." |
| `CAIXINHA_SALDO_NEGATIVO` | RN-CX-06 | "Seu saldo no Bradesco ficou negativo" | "Depois do débito de Assinaturas, o saldo é -R$ 40,00." |

### 5.3 Dados que o backend entrega em cada notificação

```json
{
  "tipo": "META_DEPOSITO_AUTOMATICO",
  "usuarioCode": "…",
  "chaveDeduplicacao": "META_DEPOSITO_AUTOMATICO:<metaCode>:2026-12",
  "referencia": { "tipo": "META", "code": "…", "nome": "Carro" },
  "competencia": "2026-12",
  "valor": "500.00",
  "contaCode": "…",
  "bancoNome": "Bradesco",
  "transacaoCode": "…",
  "linkApp": "/metas/<metaCode>"
}
```

- **RN-NOT-01:** se já existir uma notificação com a mesma `chaveDeduplicacao`, o backend não
  cria outra.
- **RN-NOT-02:** valores em texto (`"500.00"`), nunca float. A formatação em R$ fica no
  template.
- **RN-NOT-03:** o e-mail não leva saldo total da conta nem dados completos dela, só o nome do
  banco e o valor movimentado (minimização, LGPD).
- **RN-NOT-04:** o usuário pode desligar o e-mail por tipo de evento. A notificação dentro do
  app não pode ser desligada para eventos que moveram dinheiro.
- **RN-NOT-05:** falha no envio incrementa `tentativas` e grava `erro`. Até 3 tentativas com
  espera crescente. Notificação que não foi enviada nunca desfaz o depósito ou o débito.

---

## 6. Critérios de aceite resumidos

1. Clicar duas vezes rápido no check gera **um** depósito e **uma** transação.
2. Revogar sem justificativa responde 400. Com justificativa, o saldo volta para a conta de
   origem, as duas transações aparecem e o check fica riscado.
3. A transação de meta não muda o total de gastos do mês nem o consumo das caixinhas.
4. A rotina rodando duas vezes na mesma noite não duplica nada.
5. Servidor fora do ar no dia 10 e de volta no dia 12: o depósito do dia 10 acontece no dia
   12. Fora do ar do dia 28 ao dia 2 do mês seguinte: o mês anterior vira PULADO e nada é
   depositado nele.
6. Débito automático de R$ 150 seguido de extrato com R$ 149,90 na mesma conta e categoria:
   uma linha só, conciliada e com o valor do banco.
7. Caixinha de "Mercado" sem débito automático nunca é debitada pela rotina.

---

## 7. Como foi implementado (07/12/2026)

### 7.1 Onde está

| Parte | Arquivos |
|-------|----------|
| Domínio da meta | `domain/meta/` (`Meta`, `MovimentoMeta`, `CalculadoraMeta`, estados e exceções) |
| Casos de uso | `application/meta/` (`GerenciarMetaUseCase`, `MovimentarMetaUseCase`, `ConsultarMetasUseCase`, `RotinaMetasUseCase`, `MovimentadorMeta`, `NotificacoesMeta`) |
| Débito da caixinha | `application/caixinha/usecase/DebitarCaixinhaAutomaticoUseCase` |
| Rotina | `application/rotina/RotinaMeiaNoite` + `adapters/in/scheduler/RotinaMeiaNoiteScheduler` (cron `0 0 0 * * *`, fuso America/Sao_Paulo) |
| API | `MetaController` (`/metas`), campos novos em `/caixinhas`, `/categorias` e `/transacoes` |
| Banco | `scripts/migracao_metas_e_debito_automatico.sql` (Postgres). No Firestore, coleções `metas` e `movimentos_meta`; a natureza das categorias antigas é preenchida no `FirestoreSeedInitializer` |
| Frontend | `MetasCard`, `MetaModal`, débito automático no `GerenciarCaixinhasModal`, selos e filtro "Origem" em Transações |
| Testes | `MetasFluxoTest`, `DebitoAutomaticoCaixinhaTest`, `CalculadoraMetaTest` (backend) e `src/test/metas.test.ts` (frontend) |

As notificações saem pelo `DisparadorNotificacaoPort` que o Antigravity criou (push FCM + e-mail),
sempre **depois do commit**, com os tipos da seção 5.2. Foi acrescentado o tipo
`CAIXINHA_DEBITO_PENDENTE_REVISAO` (há lançamento da categoria esperando revisão, então a rotina não debita).

### 7.2 Diferenças em relação às regras

- **RN-TRX-05:** só as linhas de meta (`META_DEPOSITO`, `META_RETIRADA`) ficam travadas. Elas se
  desfazem pela própria meta (revogar ou resgatar). A linha de débito automático da caixinha continua
  podendo ser estornada pela tela de transações, porque é um gasto comum lançado pelo sistema.
  A API responde **400**, e não 409, ao tentar estornar uma linha de meta.
- **RN-CX-05 (conciliação):** roda quando o usuário **confirma a revisão** de um lançamento do extrato.
  Se houver débito automático da mesma conta, categoria e mês, com valor até 5% diferente, o débito
  automático é revertido e arquivado com a observação "Conciliado com o lançamento do extrato X".
- **RN-CAT-02:** não implementada. Não existe endpoint de edição de categoria; quando existir, a troca de
  `FIXO` para `VARIAVEL` precisa desligar o débito das caixinhas da categoria.
- **Trava da rotina:** não há ShedLock. Há uma trava em memória (uma execução por vez) e a propriedade
  `app.rotina.meia-noite.enabled`. Com mais de uma instância do backend, deixe a rotina ligada em
  apenas uma. A idempotência por competência impede depósito ou débito em dobro, mas não impede
  notificação duplicada.
- **Meses pausados** aparecem como `PULADO` no histórico. Um mês **revogado** não é refeito pela rotina:
  o usuário pode marcar de novo à mão.
- **Aviso de "Sobra para você":** fica só no frontend, na confirmação do check do mês.
- **Rota de teste da rotina:** `POST /dev/rotina-meia-noite?data=AAAA-MM-DD` (só datas do mês corrente).
  Liga com `app.rotina.endpoint-dev.enabled=true`: ligada no `application-dev.yaml` e no docker-compose
  local (`APP_ROTINA_ENDPOINT_DEV_ENABLED`). Nunca ligar em hml ou prd.

### 7.3 Para rodar

1. **Postgres:** rodar `scripts/migracao_metas_e_debito_automatico.sql` (pode rodar de novo sem erro).
2. **Firestore:** nada a fazer; o backend preenche a natureza das categorias ao subir.
3. Rebuild do backend e do frontend.

