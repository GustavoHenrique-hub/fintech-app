// Logger e rastreador de origem (cliques, navegação e chamadas de API) para o front-end web.
//
// Em produção os logs de console ficam silenciosos por padrão (habilite manualmente com
// VITE_DEBUG_LOGS=true se precisar depurar). Ainda assim, `X-Request-Id` e `X-Client-Origin`
// seguem leves e sanitizados para correlacionar requisições com o backend.

const SENSITIVE_KEYS = [
  "token",
  "senha",
  "password",
  "authorization",
  "cpf",
  "secret",
  "idtoken",
  "apikey",
  "cookie",
];

const JANELA_CLIQUE_MS = 5_000;
const MAX_ORIGEM_HEADER = 150;
const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [data-track], input[type="submit"], summary';

const COMPONENTES_GENERICOS = new Set([
  "Button",
  "Slot",
  "SlotClone",
  "Primitive",
  "TooltipTrigger",
  "DialogTrigger",
  "PopoverTrigger",
  "DropdownMenuTrigger",
  "CollapsibleTrigger",
  "ForwardRef",
  "Anonymous",
  "MotionComponent",
  "Presence",
  "FocusScope",
  "DismissableLayer",
  "RovingFocusItem",
]);

export interface CliqueRecente {
  alvo: string;
  componente?: string;
  tela: string;
  timestamp: number;
}

export interface ApiTraceMeta {
  reqId: string;
  startedAt: number;
  tela: string;
  caller?: string;
  clique?: CliqueRecente;
  clientOrigin: string;
}

let telaAtual = "init";
let ultimoClique: CliqueRecente | null = null;
let sequenciaReq = 0;

/** Retorna true quando os logs detalhados no console devem ser emitidos. */
export function isDebugLogsEnabled(): boolean {
  return Boolean(import.meta.env.DEV || import.meta.env.VITE_DEBUG_LOGS === "true");
}

/** Remove valores de campos sensíveis antes de logar objetos no console. */
export function sanitizarObjeto(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(sanitizarObjeto);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s))) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizarObjeto(v);
      }
    }
    return out;
  }
  return value;
}

function sanitizarTextoHeader(valor: string, maxLength: number): string {
  const limpo = valor
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return limpo.length > maxLength ? limpo.slice(0, maxLength) : limpo;
}

/** Gera um identificador curto de correlação para o cabeçalho X-Request-Id. */
export function gerarRequestId(): string {
  sequenciaReq = (sequenciaReq + 1) % 10_000;
  const rand = Math.random().toString(36).slice(2, 8);
  return `w-${rand}${sequenciaReq.toString(36)}`;
}

/** Atualiza a tela/rota atual usada como contexto nos logs de cliques e chamadas HTTP. */
export function definirTelaAtual(tela: string): void {
  const normalizada = sanitizarTextoHeader(tela, 60) || "desconhecida";
  if (normalizada === telaAtual) return;
  const anterior = telaAtual;
  telaAtual = normalizada;

  if (isDebugLogsEnabled()) {
    console.info(
      "%c[NAV]%c %s -> %s",
      "background:#1d4ed8;color:#fff;padding:1px 5px;border-radius:3px;font-weight:700",
      "color:inherit",
      anterior,
      normalizada,
    );
  }
}

/** Retorna a tela atual registrada. */
export function obterTelaAtual(): string {
  return telaAtual;
}

/** Retorna o último clique registrado se ainda estiver dentro da janela de correlação. */
export function obterCliqueRecente(agora = Date.now()): CliqueRecente | undefined {
  if (!ultimoClique) return undefined;
  if (agora - ultimoClique.timestamp > JANELA_CLIQUE_MS) return undefined;
  return ultimoClique;
}

/** Registra explicitamente uma interação do usuário e imprime no console em modo dev. */
export function registrarClique(alvo: string, componente?: string): CliqueRecente {
  const registro: CliqueRecente = {
    alvo: sanitizarTextoHeader(alvo, 48) || "elemento",
    componente: componente ? sanitizarTextoHeader(componente, 60) : undefined,
    tela: telaAtual,
    timestamp: Date.now(),
  };
  ultimoClique = registro;

  if (isDebugLogsEnabled()) {
    const origemComp = registro.componente ? ` | comp=${registro.componente}` : "";
    console.info(
      "%c[CLICK]%c tela=%s%s | alvo=\"%s\"",
      "background:#7c3aed;color:#fff;padding:1px 5px;border-radius:3px;font-weight:700",
      "color:inherit",
      registro.tela,
      origemComp,
      registro.alvo,
    );
  }

  return registro;
}

/** Limpa o estado em memória (útil para testes automatizados). */
export function resetarEstadoLogger(): void {
  telaAtual = "init";
  ultimoClique = null;
}

/**
 * Captura a pilha síncrona da chamada e extrai os 1-2 frames mais relevantes de `src/`,
 * ignorando infraestrutura (`api.ts`, `logger.ts`, `node_modules`).
 */
export function capturarOrigemChamada(stackRaw?: string): string | undefined {
  const stack = stackRaw ?? new Error().stack;
  if (!stack) return undefined;

  const linhas = stack.split("\n");
  const frames: string[] = [];

  for (const linha of linhas) {
    if (!linha.includes("/src/") && !linha.includes("\\src\\")) continue;
    if (
      linha.includes("/src/lib/logger.") ||
      linha.includes("\\src\\lib\\logger.") ||
      linha.includes("/src/services/api.") ||
      linha.includes("\\src\\services\\api.") ||
      linha.includes("node_modules")
    ) {
      continue;
    }

    const formatado = extrairFrameLegivel(linha);
    if (formatado && frames[frames.length - 1] !== formatado) {
      frames.push(formatado);
      if (frames.length >= 2) break;
    }
  }

  return frames.length > 0 ? frames.join(" <- ") : undefined;
}

function extrairFrameLegivel(linha: string): string | undefined {
  // Chrome/V8: "    at listarPorConta (http://localhost:3000/src/services/transacao/GetTransacao.ts:15:28)"
  // Firefox/Safari: "listarPorConta@http://localhost:3000/src/services/transacao/GetTransacao.ts:15:28"
  const matchArquivo = linha.match(/[/\\]src[/\\]([^?:)\s]+):(\d+)(?::\d+)?/);
  if (!matchArquivo) return undefined;

  const caminhoRelativo = matchArquivo[1].replace(/\\/g, "/");
  const partes = caminhoRelativo.split("/");
  const arquivo = partes[partes.length - 1];
  const numeroLinha = matchArquivo[2];

  let funcao: string | undefined;
  const matchV8 = linha.match(/at\s+(?:async\s+)?([^\s(]+)\s+\(/);
  const matchGecko = linha.match(/^\s*([^@\s]+)@/);
  const candidata = matchV8?.[1] ?? matchGecko?.[1];
  if (
    candidata &&
    !candidata.startsWith("Object.") &&
    candidata !== "queryFn" &&
    candidata !== "mutationFn" &&
    candidata !== "eval"
  ) {
    funcao = candidata.replace(/^Object\./, "");
  }

  return funcao ? `${arquivo}:${numeroLinha} (${funcao})` : `${arquivo}:${numeroLinha}`;
}

/**
 * Monta um resumo compacto e seguro para o header `X-Client-Origin`,
 * conectando os logs do front-end aos logs HTTP e SQL do backend.
 */
export function montarOrigemCliente(
  tela: string,
  clique?: CliqueRecente,
  caller?: string,
): string {
  const partes: string[] = [`web:${tela}`];
  if (clique) {
    const onde = clique.componente ? ` (${clique.componente})` : "";
    partes.push(`click:${clique.alvo}${onde}`);
  }
  if (caller) {
    const primeiroFrame = caller.split(" <- ")[0];
    partes.push(primeiroFrame);
  }
  return sanitizarTextoHeader(partes.join(" | "), MAX_ORIGEM_HEADER);
}

/** Cria o metadado completo de rastreio no momento exato da chamada da API. */
export function criarTraceApi(caller?: string): ApiTraceMeta {
  const tela = obterTelaAtual();
  const clique = obterCliqueRecente();
  const reqId = gerarRequestId();
  return {
    reqId,
    startedAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
    tela,
    caller,
    clique,
    clientOrigin: montarOrigemCliente(tela, clique, caller),
  };
}

/** Registra o disparo de uma requisição HTTP em modo dev. */
export function logApiInicio(trace: ApiTraceMeta, method: string, url: string): void {
  if (!isDebugLogsEnabled()) return;
  const detalhes: string[] = [`req=${trace.reqId}`, `tela=${trace.tela}`];
  if (trace.clique) {
    const comp = trace.clique.componente ? ` (${trace.clique.componente})` : "";
    detalhes.push(`click="${trace.clique.alvo}"${comp}`);
  }
  if (trace.caller) {
    detalhes.push(`chamada=${trace.caller}`);
  }
  console.info(
    "%c[API ->]%c %s %s | %s",
    "background:#0284c7;color:#fff;padding:1px 5px;border-radius:3px;font-weight:700",
    "color:inherit",
    method.toUpperCase(),
    url,
    detalhes.join(" | "),
  );
}

/** Registra a resposta bem-sucedida de uma requisição HTTP em modo dev. */
export function logApiSucesso(
  trace: ApiTraceMeta | undefined,
  status: number,
  method: string,
  url: string,
): void {
  if (!isDebugLogsEnabled()) return;
  const agora = typeof performance !== "undefined" ? performance.now() : Date.now();
  const duracaoMs = trace ? Math.round(agora - trace.startedAt) : 0;
  const req = trace ? ` | req=${trace.reqId}` : "";
  console.info(
    "%c[API <-]%c %d %s %s (%dms)%s",
    "background:#16a34a;color:#fff;padding:1px 5px;border-radius:3px;font-weight:700",
    "color:inherit",
    status,
    method.toUpperCase(),
    url,
    duracaoMs,
    req,
  );
}

/** Registra falha em requisição HTTP com contexto completo de origem. */
export function logApiErro(
  trace: ApiTraceMeta | undefined,
  status: number | string,
  method: string,
  url: string,
  mensagem?: string,
): void {
  if (!isDebugLogsEnabled()) return;
  const agora = typeof performance !== "undefined" ? performance.now() : Date.now();
  const duracaoMs = trace ? Math.round(agora - trace.startedAt) : 0;
  const detalhes: string[] = [];
  if (trace) {
    detalhes.push(`req=${trace.reqId}`);
    detalhes.push(`tela=${trace.tela}`);
    if (trace.clique) {
      detalhes.push(`click="${trace.clique.alvo}"`);
    }
    if (trace.caller) {
      detalhes.push(`chamada=${trace.caller}`);
    }
  }
  if (mensagem) {
    detalhes.push(`erro="${sanitizarTextoHeader(mensagem, 100)}"`);
  }
  console.warn(
    "%c[API X]%c %s %s %s (%dms)%s",
    "background:#dc2626;color:#fff;padding:1px 5px;border-radius:3px;font-weight:700",
    "color:inherit",
    String(status),
    method.toUpperCase(),
    url,
    duracaoMs,
    detalhes.length > 0 ? ` | ${detalhes.join(" | ")}` : "",
  );
}

/**
 * Extrai um rótulo legível e seguro do elemento clicado (nunca lê valores de inputs).
 */
function extrairRotuloElemento(el: Element): string {
  const custom = el.getAttribute("data-track") || el.getAttribute("data-log-origem");
  if (custom) return sanitizarTextoHeader(custom, 48);

  const aria = el.getAttribute("aria-label") || el.getAttribute("title");
  if (aria) return sanitizarTextoHeader(aria, 48);

  if (el instanceof HTMLInputElement) {
    if (el.type === "submit" || el.type === "button") {
      return sanitizarTextoHeader(el.value || el.name || "submit", 48);
    }
    return el.name ? `input:${el.name}` : `input:${el.type}`;
  }

  const texto = sanitizarTextoHeader(el.textContent ?? "", 48);
  if (texto) return texto;

  const id = el.getAttribute("id");
  return id ? `#${id}` : el.tagName.toLowerCase();
}

interface FiberLike {
  return?: FiberLike | null;
  type?: { displayName?: string; name?: string; render?: { displayName?: string; name?: string } } | string;
}

/**
 * Em modo de desenvolvimento, sobe a árvore do React Fiber a partir do elemento DOM
 * para descobrir qual componente de tela/card/modal contém o botão clicado.
 */
function descobrirComponenteReact(el: Element): string | undefined {
  try {
    const chaveFiber = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
    if (!chaveFiber) return undefined;

    let fiber = (el as unknown as Record<string, FiberLike | undefined>)[chaveFiber];
    const nomes: string[] = [];
    let passos = 0;

    while (fiber && passos < 60 && nomes.length < 2) {
      passos++;
      const tipo = fiber.type;
      let nome: string | undefined;

      if (typeof tipo === "function") {
        nome = (tipo as { displayName?: string; name?: string }).displayName || tipo.name;
      } else if (tipo && typeof tipo === "object") {
        nome = tipo.displayName || tipo.name || tipo.render?.displayName || tipo.render?.name;
      }

      if (
        nome &&
        nome.length > 2 &&
        /^[A-Z]/.test(nome) &&
        !COMPONENTES_GENERICOS.has(nome) &&
        !nome.endsWith("Provider") &&
        !nome.endsWith("Context") &&
        nomes[nomes.length - 1] !== nome
      ) {
        nomes.push(nome);
      }

      fiber = fiber.return ?? undefined;
    }

    if (nomes.length === 0) return undefined;
    return nomes.reverse().join(" > ");
  } catch {
    return undefined;
  }
}

/**
 * Instala um listener global em fase de captura para rastrear automaticamente
 * qualquer clique em botões, links, abas e itens interativos da aplicação.
 */
export function instalarRastreadorDeCliques(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const interativo = target.closest(INTERACTIVE_SELECTOR);
    if (!interativo) return;

    const alvo = extrairRotuloElemento(interativo);
    const componente = descobrirComponenteReact(interativo);
    registrarClique(alvo, componente);
  };

  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

export const logger = {
  info(message: string, context?: unknown): void {
    if (!isDebugLogsEnabled()) return;
    console.info(`[FinSight] ${message}`, context !== undefined ? sanitizarObjeto(context) : "");
  },
  warn(message: string, context?: unknown): void {
    if (!isDebugLogsEnabled()) return;
    console.warn(`[FinSight] ${message}`, context !== undefined ? sanitizarObjeto(context) : "");
  },
  error(message: string, context?: unknown): void {
    if (!isDebugLogsEnabled()) return;
    console.error(`[FinSight] ${message}`, context !== undefined ? sanitizarObjeto(context) : "");
  },
};
