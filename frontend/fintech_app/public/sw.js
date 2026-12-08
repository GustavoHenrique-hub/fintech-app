// Service Worker do FinSight (PWA).
// Regras de segurança:
// - Nunca armazena em cache chamadas /api, métodos diferentes de GET ou requisições com Authorization.
// - Faz network-first apenas para navegações HTML com fallback básico offline.

const CACHE_NAME = "finsight-shell-v1";
const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FinSight — Sem conexão</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #fafafa;
        color: #18181b;
        padding: 24px;
        text-align: center;
      }
      .card {
        max-width: 360px;
        background: #ffffff;
        border: 1px solid #e4e4e7;
        border-radius: 16px;
        padding: 28px 24px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
      }
      h1 { margin: 0 0 8px; font-size: 20px; }
      p { margin: 0 0 20px; font-size: 14px; color: #52525b; line-height: 1.5; }
      button {
        border: 0;
        border-radius: 12px;
        padding: 10px 18px;
        font-size: 14px;
        font-weight: 600;
        background: #7C5CFA;
        color: #ffffff;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Você está sem conexão</h1>
      <p>Verifique sua internet e tente novamente para acessar suas finanças no FinSight.</p>
      <button type="button" onclick="window.location.reload()">Tentar novamente</button>
    </main>
  </body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(["/manifest.webmanifest", "/icon.svg", "/icon-maskable.svg"]))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Nunca intercepta métodos != GET nem requisições autenticadas.
  if (request.method !== "GET" || request.headers.has("Authorization")) {
    return;
  }

  const url = new URL(request.url);

  // Nunca intercepta outras origens nem rotas de API.
  if (url.origin !== self.location.origin) {
    return;
  }
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
    return;
  }

  // Network-first apenas para navegações HTML com fallback offline confiável.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }),
      ),
    );
  }
});
