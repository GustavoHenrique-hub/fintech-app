-- ============================================================================
--  Torna o CPF opcional em um banco que já existe.
--
--  Por que um script à parte: o Hibernate (ddl-auto: update) cria colunas, mas
--  nunca remove um NOT NULL que já está no banco. Banco novo, criado por
--  scripts/fintechapp_schema.sql, já nasce com a coluna opcional.
--
--  A restrição UNIQUE continua: no Postgres ela aceita vários NULL, então só
--  barra dois usuários com o mesmo CPF quando o CPF for informado.
--
--  Rodar uma vez em cada banco (dev, hml, prd). No Docker:
--    docker compose -f infra/docker-compose.yml exec -T postgres \
--      psql -U <POSTGRES_USER> -d fintech_app_dev < scripts/migracao_cpf_opcional.sql
-- ============================================================================

ALTER TABLE usuarios ALTER COLUMN cpf DROP NOT NULL;

-- CPF vazio gravado antes vira NULL, para não colidir na restrição UNIQUE.
UPDATE usuarios SET cpf = NULL WHERE btrim(cpf) = '';
