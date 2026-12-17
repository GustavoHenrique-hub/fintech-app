# Extratos fictícios para teste

Arquivos **inventados** só para testar a importação de extratos (tela Extratos).
Nenhum dado aqui é real. Cada arquivo cobre um caminho diferente do backend
(`application/extrato/parser`).

| Arquivo | Formato | Lançamentos | O que testa |
|---|---|---|---|
| `01-conta-corrente-novembro.csv` | CSV com `;`, data `dd/MM/yyyy`, valor `1.234,56` | 12 | Formato brasileiro mais comum |
| `02-cartao-dezembro.csv` | CSV com `,`, data `yyyy-MM-dd`, valor `1234.56` | 8 | Formato americano e descrição com vírgula entre aspas |
| `03-poupanca-outubro.txt` | TXT com `\|`, data `dd/MM/yy`, `R$ 120,00 D/C` | 6 | Sinal vindo do sufixo D (débito) / C (crédito) |
| `04-extrato-semanal.xlsx` | Planilha: data em texto, valor numérico | 7 | Parser de XLS/XLSX (Apache POI); a coluna do meio entra na descrição |
| `05-extrato-mensal-setembro.pdf` | PDF de texto, uma linha por lançamento | 9 | Vai para a automação N8N + IA; se o N8N falhar, cai no parser local de PDF |

### Revisão em lote por categoria (06–10)

Cada arquivo tem **dois grupos de 4 ou mais lançamentos da mesma categoria** (nomes das
categorias padrão) e alguns avulsos. Use para testar a seleção de vários pendentes +
categoria em comum no modal "Revisar extrato".

| Arquivo | Formato | Lançamentos | Grupos |
|---|---|---|---|
| `06-lote-supermercado-uber.csv` | CSV `;` BR | 10 | Supermercado (5) · Uber/99 (4) |
| `07-lote-delivery-streaming.csv` | CSV `,` US | 10 | Delivery (5) · Streaming (4) |
| `08-lote-freelance-farmacia.txt` | TXT `|` D/C | 9 | Freelance (4, receita) · Farmácia (4) |
| `09-lote-lanchonete-transporte.xlsx` | XLSX | 10 | Lanchonete (5) · Transporte (4) |
| `10-lote-moradia-supermercado.pdf` | PDF | 10 | Supermercado (5) · Moradia (4) |

O cabeçalho e as linhas de período e saldo final são ignorados de propósito.

**Duplicados:** o backend recusa o mesmo arquivo duas vezes (hash do conteúdo).
Para importar de novo, apague o extrato na lista ou use "Reenviar".

Para gerar outra vez (ou criar variações), rode o gerador:

```powershell
node scripts/extratos-teste/gerar-extratos.cjs scripts/extratos-teste
```
