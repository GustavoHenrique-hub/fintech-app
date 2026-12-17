// Gera extratos FICTÍCIOS para testar a importação (CSV, CSV, TXT, XLSX, PDF).
// 01–05: um por caminho do parser. 06–10: grupos de 4+ itens da mesma categoria,
// para testar a revisão em lote por categoria.
// Uso: node gerar-extratos.cjs <pasta-de-saida>
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

// ── 1. CSV ';' formato BR (dd/MM/yyyy, 1.234,56) ────────────────────────────
const csv1 = [
  "Data;Descrição (dados fictícios para teste);Valor",
  "03/11/2026;Salário Empresa Exemplo LTDA;6.500,00",
  "04/11/2026;Aluguel apartamento;-1.800,00",
  "05/11/2026;Conta de luz;-187,43",
  "06/11/2026;Supermercado Pão de Açúcar;-412,87",
  "08/11/2026;Uber viagem;-23,90",
  "10/11/2026;Netflix assinatura;-55,90",
  "12/11/2026;Farmácia Drogasil;-64,30",
  "15/11/2026;Pix recebido Maria Exemplo;250,00",
  "18/11/2026;iFood pedido;-58,70",
  "20/11/2026;Academia Smart Fit;-119,90",
  "25/11/2026;Posto Shell combustível;-230,00",
  "28/11/2026;Rendimento poupança;12,34",
].join("\r\n") + "\r\n";
fs.writeFileSync(path.join(out, "01-conta-corrente-novembro.csv"), csv1, "utf8");

// ── 2. CSV ',' formato US (yyyy-MM-dd, 1234.56) — descrição com vírgula entre aspas ──
const csv2 = [
  "date,description (fake test data),amount",
  "2026-12-01,Spotify Premium,-21.90",
  "2026-12-01,\"Restaurante Sabor, Arte e Cia\",-156.00",
  "2026-12-02,Amazon compra livro,-89.90",
  "2026-12-02,Uber Eats,-47.35",
  "2026-12-03,Cinema ingresso,-64.00",
  "2026-12-03,Estorno compra Amazon,89.90",
  "2026-12-04,Metrô recarga,-50.00",
  "2026-12-04,Mercado Livre eletrônicos,-1249.99",
].join("\n") + "\n";
fs.writeFileSync(path.join(out, "02-cartao-dezembro.csv"), csv2, "utf8");

// ── 3. TXT '|' com R$ e sufixo D/C (o sinal vem do D/C) ─────────────────────
const txt3 = [
  "DATA|HISTÓRICO (EXTRATO FICTÍCIO - TESTE)|VALOR",
  "01/10/26|Saldo transferido conta corrente|R$ 1.000,00 C",
  "05/10/26|Aplicação automática|R$ 300,00 C",
  "10/10/26|Resgate para pagamento|R$ 150,00 D",
  "15/10/26|Rendimento do mês|R$ 8,21 C",
  "20/10/26|Transferência para Nubank|R$ 200,00 D",
  "31/10/26|Rendimento juros|R$ 4,57 C",
].join("\r\n") + "\r\n";
fs.writeFileSync(path.join(out, "03-poupanca-outubro.txt"), txt3, "utf8");

// ── 4. XLSX (datas como texto, valores numéricos) ──────────────────────────
const linhasXlsx = [
  ["Data", "Descrição (dados fictícios)", "Categoria sugerida", "Valor"],
  ["23/11/2026", "Padaria Pão Quente", "Alimentação", -18.5],
  ["24/11/2026", "99 Táxi", "Transporte", -31.2],
  ["25/11/2026", "Freela design de logo", "Renda extra", 1200],
  ["26/11/2026", "Livraria Cultura", "Educação", -79.9],
  ["27/11/2026", "Pet shop ração", "Pets", -145.6],
  ["28/11/2026", "Conta de internet", "Moradia", -99.99],
  ["29/11/2026", "Barbearia", "Cuidados pessoais", -45],
];
fs.writeFileSync(path.join(out, "04-extrato-semanal.xlsx"), gerarXlsx(linhasXlsx));

// ── 5. PDF (texto simples, uma linha por lançamento: data  descrição  valor) ─
const linhasPdf = [
  "EXTRATO FICTICIO - SOMENTE PARA TESTE DO FINSIGHT",
  "Periodo: 01/09/2026 a 30/09/2026",
  "",
  "Data        Descricao                              Valor",
  "02/09/2026  Salario Empresa Exemplo                6.500,00",
  "03/09/2026  Aluguel                               -1.800,00",
  "05/09/2026  Supermercado Extra                      -389,15",
  "09/09/2026  Conta de agua                            -78,40",
  "12/09/2026  Uber                                     -19,80",
  "16/09/2026  Restaurante japones                     -142,00",
  "20/09/2026  Pix recebido Joao Exemplo                300,00",
  "24/09/2026  Plano de saude                          -420,00",
  "28/09/2026  Livraria                                 -59,90",
  "",
  "Saldo final do periodo: 3.890,75",
];
fs.writeFileSync(path.join(out, "05-extrato-mensal-setembro.pdf"), gerarPdf(linhasPdf));

// ════════════════════════════════════════════════════════════════════════════
// 06–10: revisão em lote — cada arquivo tem 2 grupos de 4+ itens da mesma
// categoria (nomes das categorias padrão do seed) e alguns avulsos.
// ════════════════════════════════════════════════════════════════════════════

// ── 6. CSV ';' BR — Supermercado (5) + Uber/99 (4) ─────────────────────────
const csv6 = [
  "Data;Descrição (dados fictícios para teste);Valor",
  "02/11/2026;Supermercado Carrefour;-326,40",
  "04/11/2026;Uber viagem centro;-18,70",
  "07/11/2026;Supermercado Assaí Atacadista;-512,93",
  "09/11/2026;99 Pop corrida;-24,15",
  "11/11/2026;Supermercado Dia;-87,60",
  "13/11/2026;Uber viagem aeroporto;-62,30",
  "16/11/2026;Supermercado Pão de Açúcar;-241,18",
  "19/11/2026;99 Pop corrida noite;-29,90",
  "22/11/2026;Supermercado Extra;-198,75",
  "26/11/2026;Conta de luz Enel;-203,11",
].join("\r\n") + "\r\n";
fs.writeFileSync(path.join(out, "06-lote-supermercado-uber.csv"), csv6, "utf8");

// ── 7. CSV ',' US — Delivery (5) + Streaming (4) ───────────────────────────
const csv7 = [
  "date,description (fake test data),amount",
  "2026-11-01,iFood pedido pizza,-72.90",
  "2026-11-02,Netflix assinatura,-55.90",
  "2026-11-04,Uber Eats hamburguer,-48.50",
  "2026-11-05,Spotify Premium,-21.90",
  "2026-11-08,iFood pedido japonês,-96.40",
  "2026-11-10,Disney Plus,-43.90",
  "2026-11-14,Rappi mercado,-61.25",
  "2026-11-15,\"Max (HBO), plano mensal\",-34.90",
  "2026-11-21,iFood pedido marmita,-32.00",
  "2026-11-27,Farmácia Pague Menos,-38.70",
].join("\n") + "\n";
fs.writeFileSync(path.join(out, "07-lote-delivery-streaming.csv"), csv7, "utf8");

// ── 8. TXT '|' D/C — Freelance (4, crédito) + Farmácia (4, débito) ─────────
const txt8 = [
  "DATA|HISTÓRICO (EXTRATO FICTÍCIO - TESTE)|VALOR",
  "03/11/26|Pix recebido freela site institucional|R$ 1.800,00 C",
  "05/11/26|Drogasil medicamentos|R$ 84,90 D",
  "09/11/26|Pix recebido freela identidade visual|R$ 950,00 C",
  "12/11/26|Droga Raia vitaminas|R$ 112,40 D",
  "17/11/26|Pix recebido freela manutenção app|R$ 620,00 C",
  "20/11/26|Farmácia São Paulo|R$ 46,75 D",
  "24/11/26|Pix recebido freela landing page|R$ 1.150,00 C",
  "27/11/26|Drogaria Pacheco|R$ 29,90 D",
  "30/11/26|Consulta dermatologista|R$ 350,00 D",
].join("\r\n") + "\r\n";
fs.writeFileSync(path.join(out, "08-lote-freelance-farmacia.txt"), txt8, "utf8");

// ── 9. XLSX — Lanchonete (5) + Transporte (4) ──────────────────────────────
const linhasXlsx9 = [
  ["Data", "Descrição (dados fictícios)", "Observação", "Valor"],
  ["16/11/2026", "Lanchonete do Zé", "café da manhã", -14.5],
  ["16/11/2026", "Metrô recarga bilhete", "mensal", -100],
  ["17/11/2026", "Lanchonete Pastel da Feira", "almoço", -22],
  ["18/11/2026", "Posto Ipiranga combustível", "gasolina", -210.4],
  ["19/11/2026", "Lanchonete Subway", "almoço", -31.9],
  ["20/11/2026", "Estacionamento shopping", "2 horas", -18],
  ["21/11/2026", "Lanchonete Bob's", "lanche", -27.8],
  ["22/11/2026", "Pedágio rodovia", "viagem", -12.6],
  ["23/11/2026", "Lanchonete Casa do Pão de Queijo", "café", -16.4],
  ["24/11/2026", "Salário Empresa Exemplo LTDA", "mensal", 6500],
];
fs.writeFileSync(path.join(out, "09-lote-lanchonete-transporte.xlsx"), gerarXlsx(linhasXlsx9));

// ── 10. PDF — Moradia (4) + Supermercado (5) ───────────────────────────────
const linhasPdf10 = [
  "EXTRATO FICTICIO - SOMENTE PARA TESTE DO FINSIGHT",
  "Periodo: 01/10/2026 a 31/10/2026",
  "",
  "Data        Descricao                              Valor",
  "01/10/2026  Aluguel apartamento                   -1.800,00",
  "03/10/2026  Supermercado Carrefour                  -287,45",
  "05/10/2026  Condominio                              -650,00",
  "08/10/2026  Supermercado Assai                      -431,20",
  "10/10/2026  IPTU parcela 10                         -145,30",
  "14/10/2026  Supermercado Dia                         -93,80",
  "15/10/2026  Internet fibra                           -99,90",
  "20/10/2026  Supermercado Extra                      -176,55",
  "27/10/2026  Supermercado Pao de Acucar              -219,90",
  "30/10/2026  Pix recebido Joao Exemplo                200,00",
  "",
  "Saldo final do periodo: -4.404,10",
];
fs.writeFileSync(path.join(out, "10-lote-moradia-supermercado.pdf"), gerarPdf(linhasPdf10));

console.log(fs.readdirSync(out).join("\n"));

// ────────────────────────────────────────────────────────────────────────────
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function gerarXlsx(linhas) {
  const col = (i) => String.fromCharCode(65 + i);
  const rows = linhas.map((cols, r) =>
    `<row r="${r + 1}">` + cols.map((v, c) => {
      const ref = `${col(c)}${r + 1}`;
      return typeof v === "number"
        ? `<c r="${ref}"><v>${v}</v></c>`
        : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
    }).join("") + `</row>`).join("");

  const arquivos = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Extrato" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`,
  };
  return zip(arquivos);
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(arquivos) {
  const locais = [], central = [];
  let offset = 0;
  for (const [nome, conteudo] of Object.entries(arquivos)) {
    const dados = Buffer.from(conteudo, "utf8");
    const comp = zlib.deflateRawSync(dados);
    const nomeBuf = Buffer.from(nome, "utf8");
    const crc = crc32(dados);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(8, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(dados.length, 22);
    lh.writeUInt16LE(nomeBuf.length, 26); lh.writeUInt16LE(0, 28);
    locais.push(lh, nomeBuf, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0, 8); ch.writeUInt16LE(8, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(dados.length, 24);
    ch.writeUInt16LE(nomeBuf.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, nomeBuf);
    offset += 30 + nomeBuf.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(Object.keys(arquivos).length, 8); fim.writeUInt16LE(Object.keys(arquivos).length, 10);
  fim.writeUInt32LE(cd.length, 12); fim.writeUInt32LE(offset, 16);
  return Buffer.concat([...locais, cd, fim]);
}

function gerarPdf(linhas) {
  const pdfStr = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  // Uma linha de texto por Td: o PDFTextStripper devolve cada uma em sua própria linha.
  let stream = "BT\n/F1 10 Tf\n14 TL\n50 790 Td\n";
  for (const l of linhas) stream += `(${pdfStr(l)}) Tj T*\n`;
  stream += "ET\n";

  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
