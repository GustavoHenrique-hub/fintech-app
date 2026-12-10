const SENSITIVE_KEYS = ["token", "senha", "password", "authorization", "cpf", "secret", "idtoken"];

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

export const logger = {
  info(message: string, context?: unknown): void {
    if (__DEV__) {
      console.log(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
  warn(message: string, context?: unknown): void {
    if (__DEV__) {
      console.warn(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
  error(message: string, context?: unknown): void {
    if (__DEV__) {
      console.error(`[FinSight] ${message}`, context !== undefined ? sanitize(context) : "");
    }
  },
};
