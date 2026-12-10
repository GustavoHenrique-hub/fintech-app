# FintechApp - DAO com Oracle (RM570791)

Atividade: exibir e cadastrar informacoes de uma listagem do FINTECH com banco de dados.

## Como executar
1. Crie as tabelas na instancia Oracle da FIAP rodando `sql/01_ddl_oracle.sql`
   (cria as tabelas `T_FIN_*` e carrega bancos/categorias usados pelas FKs).
2. Preencha a senha em `db.properties` (usuario `RM570791`, url `oracle.fiap.com.br:1521:ORCL`).
3. Abra o projeto no IntelliJ (Java 17) e execute a configuracao **Teste** (`com.fintech.Teste`).

O driver JDBC (`lib/ojdbc11-23.5.0.24.07.jar`) ja esta referenciado no modulo.

## Estrutura
| Pacote | Conteudo |
|---|---|
| `com.fintech.model` | Entidades: `Usuario`, `ContaFinanceira`, `Transacao` (receita/despesa), `Investimento`, `Banco`, `Categoria` |
| `com.fintech.dao` | `ConnectionManager` e as DAOs com `insert()` e `getAll()` |
| `com.fintech.exception` | `DBException`: traduz erros do Oracle (banco fora do ar, tabela inexistente, FK, unique...) |
| `com.fintech.Teste` | `main()`: cadastra 5 registros de cada entidade e lista tudo com `getAll()` |

## Entidades com insert() + getAll()
- **Usuario** -> `T_FIN_USUARIOS`
- **ContaFinanceira** -> `T_FIN_CONTAS_FINANCEIRAS`
- **Transacao** (receitas e despesas) -> `T_FIN_TRANSACOES` (o insert tambem atualiza o saldo da conta, com commit/rollback)
- **Investimento** -> `T_FIN_INVESTIMENTOS`

`BancoDAO` e `CategoriaDAO` tem apenas `getAll()`, para buscar os dados de dominio usados nas chaves estrangeiras.
