/**
 * Gera UUID v4 compatível com o header `Idempotency-Key` do backend Spring Boot
 * (`^[A-Za-z0-9_-]{8,100}$`), usando expo-crypto quando disponível e fallback RFC 4122.
 */
export function generateIdempotencyKey(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Crypto = require("expo-crypto") as { randomUUID?: () => string };
    if (typeof Crypto?.randomUUID === "function") {
      return Crypto.randomUUID();
    }
  } catch {
    // Fallback for Node/Jest or environments without native expo-crypto
  }

  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
