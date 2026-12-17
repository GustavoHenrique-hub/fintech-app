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

const PRESS_WINDOW_MS = 5_000;
const MAX_ORIGIN_HEADER = 150;

const IGNORED_FN_NAMES = new Set([
  "anonymous",
  "eval",
  "apply",
  "call",
  "step",
  "next",
  "_next",
  "tryCallOne",
  "tryCallTwo",
  "doResolve",
  "Promise",
  "queryFn",
  "mutationFn",
  "attachTrace",
  "captureCallOrigin",
  "createApiTrace",
  "request",
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "options",
  "postForm",
  "putForm",
  "patchForm",
]);

export interface RecentPress {
  component: string;
  label: string;
  screen: string;
  timestamp: number;
}

export interface ApiTraceMeta {
  reqId: string;
  startedAt: number;
  screen: string;
  caller?: string;
  press?: RecentPress;
  clientOrigin: string;
}

let currentScreen = "/";
let lastPress: RecentPress | null = null;
let reqSequence = 0;

function isDevMode(): boolean {
  const g = globalThis as { __DEV__?: boolean };
  return typeof g.__DEV__ === "boolean" ? g.__DEV__ : process.env.NODE_ENV !== "production";
}

function sanitizeHeaderText(value: string, maxLength: number): string {
  const clean = value
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return clean.length > maxLength ? clean.slice(0, maxLength) : clean;
}

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s))) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitize(v);
      }
    }
    return out;
  }
  return value;
}

export function generateRequestId(): string {
  reqSequence = (reqSequence + 1) % 10_000;
  const rand = Math.random().toString(36).slice(2, 8);
  return `m-${rand}${reqSequence.toString(36)}`;
}

export function setCurrentScreen(screen: string): void {
  const normalized = sanitizeHeaderText(screen || "/", 60) || "/";
  if (normalized === currentScreen) return;
  const previous = currentScreen;
  currentScreen = normalized;
  if (isDevMode()) {
    console.log(`[FinSight][NAV] ${previous} -> ${normalized}`);
  }
}

export function getCurrentScreen(): string {
  return currentScreen;
}

export function getLastPress(now = Date.now()): RecentPress | undefined {
  if (!lastPress) return undefined;
  if (now - lastPress.timestamp > PRESS_WINDOW_MS) return undefined;
  return lastPress;
}

export function trackPress(component: string, label: string, detail?: string): RecentPress {
  const cleanComponent = sanitizeHeaderText(component, 40) || "Pressable";
  const cleanLabel = sanitizeHeaderText(label, 48) || "acao";
  const record: RecentPress = {
    component: cleanComponent,
    label: cleanLabel,
    screen: currentScreen,
    timestamp: Date.now(),
  };
  lastPress = record;

  if (isDevMode()) {
    const suffix = detail ? ` | ${sanitizeHeaderText(detail, 60)}` : "";
    console.log(
      `[FinSight][CLICK] tela=${record.screen} | comp=${record.component} | alvo="${record.label}"${suffix}`,
    );
  }
  return record;
}

export function resetLoggerState(): void {
  currentScreen = "/";
  lastPress = null;
}

/**
 * Extrai a origem da chamada JS/TS a partir da pilha síncrona.
 * Suporta tanto caminhos de código-fonte (`src/...`) quanto pilhas do Hermes em runtime
 * (onde `index.bundle` é exibido, aproveitando o nome da função original).
 */
export function captureCallOrigin(stackRaw?: string): string | undefined {
  const stack = stackRaw ?? new Error().stack;
  if (!stack) return undefined;

  const lines = stack.split("\n");
  const frames: string[] = [];

  for (const line of lines) {
    if (
      line.includes("core/logger/logger") ||
      line.includes("core\\logger\\logger") ||
      line.includes("data/http/httpClient") ||
      line.includes("data\\http\\httpClient") ||
      line.includes("node_modules")
    ) {
      continue;
    }

    const parsed = parseStackFrame(line);
    if (parsed && frames[frames.length - 1] !== parsed) {
      frames.push(parsed);
      if (frames.length >= 2) break;
    }
  }

  return frames.length > 0 ? frames.join(" <- ") : undefined;
}

function parseStackFrame(line: string): string | undefined {
  const srcMatch = line.match(/[/\\]src[/\\]([^?:)\s]+):(\d+)(?::\d+)?/);
  const fnMatch = line.match(/at\s+(?:async\s+)?([^\s(]+)\s+\(/) ?? line.match(/^\s*([^@\s]+)@/);
  const rawFn = fnMatch?.[1]?.replace(/^Object\./, "");
  const cleanFn = rawFn && !IGNORED_FN_NAMES.has(rawFn) && !rawFn.startsWith("?") ? rawFn : undefined;

  if (srcMatch?.[1] && srcMatch[2]) {
    const parts = srcMatch[1].replace(/\\/g, "/").split("/");
    const file = parts[parts.length - 1] ?? srcMatch[1];
    const lineNum = srcMatch[2];
    return cleanFn ? `${file}:${lineNum} (${cleanFn})` : `${file}:${lineNum}`;
  }

  // Fallback para Hermes bundle em dispositivo físico/emulador
  if (cleanFn && (line.includes("index.bundle") || line.includes("address at"))) {
    return cleanFn;
  }

  return undefined;
}

export function buildClientOrigin(
  screen: string,
  press?: RecentPress,
  caller?: string,
): string {
  const parts: string[] = [`mobile:${screen}`];
  if (press) {
    parts.push(`click:${press.label} (${press.component})`);
  }
  if (caller) {
    const firstFrame = caller.split(" <- ")[0];
    if (firstFrame) {
      parts.push(firstFrame);
    }
  }
  return sanitizeHeaderText(parts.join(" | "), MAX_ORIGIN_HEADER);
}

export function createApiTrace(caller?: string): ApiTraceMeta {
  const screen = getCurrentScreen();
  const press = getLastPress();
  const reqId = generateRequestId();
  return {
    reqId,
    startedAt: Date.now(),
    screen,
    caller,
    press,
    clientOrigin: buildClientOrigin(screen, press, caller),
  };
}

export function logApiStart(trace: ApiTraceMeta, method: string, url: string): void {
  if (!isDevMode()) return;
  const parts: string[] = [`req=${trace.reqId}`, `tela=${trace.screen}`];
  if (trace.press) {
    parts.push(`click="${trace.press.label}" (${trace.press.component})`);
  }
  if (trace.caller) {
    parts.push(`chamada=${trace.caller}`);
  }
  console.log(`[FinSight][API ->] ${method.toUpperCase()} ${url} | ${parts.join(" | ")}`);
}

export function logApiSuccess(
  trace: ApiTraceMeta | undefined,
  status: number,
  method: string,
  url: string,
): void {
  if (!isDevMode()) return;
  const elapsedMs = trace ? Math.max(0, Date.now() - trace.startedAt) : 0;
  const req = trace ? ` | req=${trace.reqId}` : "";
  console.log(`[FinSight][API <-] ${status} ${method.toUpperCase()} ${url} (${elapsedMs}ms)${req}`);
}

export function logApiError(
  trace: ApiTraceMeta | undefined,
  status: number | string,
  code: string,
  method: string,
  url: string,
): void {
  if (!isDevMode()) return;
  const elapsedMs = trace ? Math.max(0, Date.now() - trace.startedAt) : 0;
  const parts: string[] = [`code=${code}`];
  if (trace) {
    parts.push(`req=${trace.reqId}`, `tela=${trace.screen}`);
    if (trace.press) {
      parts.push(`click="${trace.press.label}" (${trace.press.component})`);
    }
    if (trace.caller) {
      parts.push(`chamada=${trace.caller}`);
    }
  }
  console.warn(
    `[FinSight][API X] ${status} ${method.toUpperCase()} ${url} (${elapsedMs}ms) | ${parts.join(" | ")}`,
  );
}

export const logger = {
  info(message: string, context?: unknown): void {
    if (isDevMode()) {
      console.log(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
  warn(message: string, context?: unknown): void {
    if (isDevMode()) {
      console.warn(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
  error(message: string, context?: unknown): void {
    if (isDevMode()) {
      console.error(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
  trackPress,
  setCurrentScreen,
};
