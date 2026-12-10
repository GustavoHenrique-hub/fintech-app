// ==============================================================================
//  Gera uma página HTML com o QR Code do Expo Go (imagem SVG de verdade).
//
//  O QR que o Expo imprime no log é feito de caracteres (▄ █) e sai deformado no
//  visualizador de logs do Docker Desktop, e a câmera não lê. Esta página resolve.
//
//  Chamado pelo subir-docker.ps1 dentro da imagem node:22-bookworm-slim (a mesma
//  base do mobile), usando o qrcode-terminal que já vem junto com o npm, sem
//  instalar nada:
//      node qr-expo-go.js <url exp://...> <arquivo de saída .html>
// ==============================================================================
const fs = require("fs");
const path = require("path");

const [url, saida] = process.argv.slice(2);
if (!url || !saida) {
  console.error("uso: node qr-expo-go.js <url> <saida.html>");
  process.exit(2);
}

// O npm traz o qrcode-terminal; o diretório global muda conforme a instalação.
const candidatos = [
  "/usr/local/lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode",
  path.join(path.dirname(process.execPath), "node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode"),
];
const base = candidatos.find((p) => fs.existsSync(p));
if (!base) {
  console.error("qrcode-terminal do npm não encontrado");
  process.exit(1);
}
const QRCode = require(base);
const NivelCorrecao = require(path.join(base, "QRErrorCorrectLevel"));

const qr = new QRCode(-1, NivelCorrecao.M);
qr.addData(url);
qr.make();

const n = qr.getModuleCount();
const margem = 4; // zona de silêncio exigida pela especificação do QR
let caminho = "";
for (let r = 0; r < n; r++) {
  for (let c = 0; c < n; c++) {
    if (qr.isDark(r, c)) caminho += `M${c + margem} ${r + margem}h1v1h-1z`;
  }
}
const lado = n + 2 * margem;
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges">` +
  `<rect width="100%" height="100%" fill="#fff"/><path d="${caminho}" fill="#000"/></svg>`;

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>FinSight — QR do Expo Go</title>
<style>
  body { font-family: system-ui, sans-serif; background: #f4f2fb; color: #1d1b29; margin: 0;
         display: flex; justify-content: center; padding: 32px 16px; }
  main { background: #fff; border-radius: 16px; padding: 28px; max-width: 420px; text-align: center;
         box-shadow: 0 4px 24px rgba(0,0,0,.08); }
  h1 { font-size: 20px; margin: 0 0 16px; }
  .qr svg { width: 300px; height: 300px; }
  code { display: inline-block; background: #efecf9; padding: 6px 10px; border-radius: 6px;
         font-size: 16px; user-select: all; }
  ol { text-align: left; line-height: 1.5; padding-left: 20px; }
  small { color: #6b6880; }
</style>
</head>
<body>
<main>
  <h1>Abrir o FinSight no Expo Go</h1>
  <div class="qr">${svg}</div>
  <p><code>${url}</code></p>
  <ol>
    <li><b>Android:</b> abra o app Expo Go e toque em <i>Scan QR code</i> (a câmera comum não abre <code>exp://</code>).</li>
    <li><b>iPhone:</b> aponte a câmera; ela abre o Expo Go.</li>
    <li>Sem câmera: no Expo Go, <i>Enter URL manually</i> e digite o endereço acima.</li>
    <li>O celular precisa estar no mesmo Wi-Fi do computador.</li>
  </ol>
  <small>Se o app não carregar, espere o container <b>fintech-mobile</b> ficar <i>healthy</i>
  no Docker Desktop (a primeira compilação leva alguns minutos).</small>
</main>
</body>
</html>
`;

fs.writeFileSync(saida, html, "utf8");
