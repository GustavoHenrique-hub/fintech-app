import type { Extrato } from "../../domain/entities";

export interface ExtratoStreamEvent {
  tipo: "extrato_atualizado" | "extrato_removido";
  origem?: string;
  extrato: Extrato;
  emitidoEm?: string;
}

/**
 * Faz o parse de um bloco SSE (`event:` + `data:` separados por linha em branco).
 */
export function parseSseBlock(block: string): ExtratoStreamEvent | null {
  let eventName = "message";
  const dataLines: string[] = [];

  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(":")) continue;
    if (rawLine.startsWith("event:")) {
      eventName = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      dataLines.push(rawLine.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  if (eventName !== "extrato_atualizado" && eventName !== "extrato_removido") return null;

  try {
    const parsed = JSON.parse(dataLines.join("\n")) as ExtratoStreamEvent;
    if (parsed?.extrato?.id != null) {
      return {
        ...parsed,
        tipo: parsed.tipo ?? eventName,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Consome blocos SSE completos de um buffer incremental e retorna o restante pendente.
 */
export function drainSseBuffer(
  buffer: string,
  onEvent: (event: ExtratoStreamEvent) => void,
): string {
  let remaining = buffer;
  let sepIdx: number;

  while ((sepIdx = remaining.search(/\r?\n\r?\n/)) !== -1) {
    const block = remaining.slice(0, sepIdx);
    const sepLen = remaining.slice(sepIdx).startsWith("\r\n\r\n") ? 4 : 2;
    remaining = remaining.slice(sepIdx + sepLen);
    if (block.trim()) {
      const event = parseSseBlock(block);
      if (event) onEvent(event);
    }
  }

  return remaining;
}
