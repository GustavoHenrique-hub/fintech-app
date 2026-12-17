// Stream SSE autenticado para eventos em tempo real dos extratos do usuário
// (`GET /extratos/usuario/{usuarioId}/stream`).
//
// Substitui o polling periódico (4s): sempre que um extrato chega pelo app,
// Telegram ou WhatsApp — ou muda de etapa no N8N (validando → extraindo →
// classificando → pendente_revisao/concluido/erro_*) — o backend empurra o
// `Extrato` atualizado por aqui.
import { TOKEN_KEY } from "@/lib/constants";
import { storage } from "@/lib/storage";
import type { Extrato } from "@/types/api";

export interface ExtratoStreamEvent {
  tipo: "extrato_atualizado" | "extrato_removido";
  origem?: string;
  extrato: Extrato;
  emitidoEm?: string;
}

export interface ExtratoStreamCallbacks {
  onEvento: (evento: ExtratoStreamEvent) => void;
  onReconectar?: () => void;
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? "/api").replace(/\/+$/, "");

function processarBlocoSse(
  bloco: string,
  onEvento: (evento: ExtratoStreamEvent) => void,
) {
  let nomeEvento = "message";
  const linhasData: string[] = [];

  for (const linhaRaw of bloco.split(/\r?\n/)) {
    if (!linhaRaw || linhaRaw.startsWith(":")) continue;
    if (linhaRaw.startsWith("event:")) {
      nomeEvento = linhaRaw.slice(6).trim();
    } else if (linhaRaw.startsWith("data:")) {
      linhasData.push(linhaRaw.slice(5).trimStart());
    }
  }

  if (linhasData.length === 0) return;
  if (nomeEvento !== "extrato_atualizado" && nomeEvento !== "extrato_removido") return;

  try {
    const parsed = JSON.parse(linhasData.join("\n")) as ExtratoStreamEvent;
    if (parsed?.extrato?.id != null) {
      onEvento({
        ...parsed,
        tipo: parsed.tipo ?? nomeEvento,
      });
    }
  } catch {
    // Frame incompleto ou malformado — ignora sem derrubar o stream.
  }
}

interface ConexaoCompartilhada {
  listeners: Set<ExtratoStreamCallbacks>;
  fechar: () => void;
}

const conexoesAtivas = new Map<number, ConexaoCompartilhada>();

function iniciarConexao(usuarioId: number, listeners: Set<ExtratoStreamCallbacks>): () => void {
  let encerrado = false;
  let controller: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let tentativa = 0;
  let jaConectouAntes = false;

  const agendarReconexao = () => {
    if (encerrado) return;
    const atrasoMs = Math.min(30_000, 2_000 * 2 ** Math.min(tentativa, 4));
    tentativa += 1;
    retryTimer = setTimeout(() => {
      void conectar();
    }, atrasoMs);
  };

  const conectar = async () => {
    if (encerrado) return;
    const token = storage.getItem(TOKEN_KEY);
    if (!token) return;

    controller = new AbortController();
    try {
      const resp = await fetch(`${BASE_URL}/extratos/usuario/${usuarioId}/stream`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream",
          "Cache-Control": "no-cache",
        },
        signal: controller.signal,
      });

      if (resp.status === 401 || resp.status === 403) {
        // Sessão expirada ou sem acesso — não entra em loop de reconexão.
        return;
      }
      if (!resp.ok || !resp.body) {
        agendarReconexao();
        return;
      }

      tentativa = 0;
      if (jaConectouAntes) {
        listeners.forEach((cb) => cb.onReconectar?.());
      }
      jaConectouAntes = true;

      const reader = resp.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (!encerrado) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sepIndex: number;
        while ((sepIndex = buffer.search(/\r?\n\r?\n/)) !== -1) {
          const bloco = buffer.slice(0, sepIndex);
          const matchLen = buffer.slice(sepIndex).startsWith("\r\n\r\n") ? 4 : 2;
          buffer = buffer.slice(sepIndex + matchLen);
          if (bloco.trim()) {
            processarBlocoSse(bloco, (evt) => listeners.forEach((cb) => cb.onEvento(evt)));
          }
        }
      }

      if (!encerrado) {
        agendarReconexao();
      }
    } catch {
      if (!encerrado) {
        agendarReconexao();
      }
    }
  };

  void conectar();

  return () => {
    encerrado = true;
    if (retryTimer) clearTimeout(retryTimer);
    controller?.abort();
  };
}

/**
 * Inscreve o cliente no stream SSE do usuário, compartilhando uma única
 * conexão HTTP por `usuarioId` mesmo se vários componentes usarem `useExtratos()`.
 */
export function assinarStreamExtratos(
  usuarioId: number,
  callbacks: ExtratoStreamCallbacks,
): () => void {
  let conexao = conexoesAtivas.get(usuarioId);
  if (!conexao) {
    const listeners = new Set<ExtratoStreamCallbacks>();
    const fechar = iniciarConexao(usuarioId, listeners);
    conexao = { listeners, fechar };
    conexoesAtivas.set(usuarioId, conexao);
  }

  conexao.listeners.add(callbacks);

  return () => {
    const atual = conexoesAtivas.get(usuarioId);
    if (!atual) return;
    atual.listeners.delete(callbacks);
    if (atual.listeners.size === 0) {
      atual.fechar();
      conexoesAtivas.delete(usuarioId);
    }
  };
}
