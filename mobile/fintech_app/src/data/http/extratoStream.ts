import { AppState, Platform, type AppStateStatus } from "react-native";
import { secureTokenStorage } from "../storage/secureTokenStorage";
import { getActiveApiBaseUrl } from "./httpClient";
import { drainSseBuffer, type ExtratoStreamEvent } from "./sseParser";

export type { ExtratoStreamEvent };
export { drainSseBuffer, parseSseBlock } from "./sseParser";

export interface ExtratoStreamCallbacks {
  onEvent: (event: ExtratoStreamEvent) => void;
  onReconnect?: () => void;
}

interface SharedConnection {
  listeners: Set<ExtratoStreamCallbacks>;
  close: () => void;
}

const activeConnections = new Map<number, SharedConnection>();

function startConnection(usuarioId: number, listeners: Set<ExtratoStreamCallbacks>): () => void {
  let disposed = false;
  let paused = AppState.currentState !== "active" && Platform.OS !== "web";
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;
  let hasConnectedBefore = false;
  let abortCurrent: (() => void) | null = null;

  const notifyEvent = (event: ExtratoStreamEvent) => {
    listeners.forEach((cb) => cb.onEvent(event));
  };

  const notifyReconnect = () => {
    listeners.forEach((cb) => cb.onReconnect?.());
  };

  const clearRetry = () => {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const scheduleReconnect = () => {
    if (disposed || paused) return;
    clearRetry();
    const delayMs = Math.min(30_000, 2_000 * 2 ** Math.min(attempt, 4));
    attempt += 1;
    retryTimer = setTimeout(() => {
      void connect();
    }, delayMs);
  };

  const connectWeb = async (url: string, token: string) => {
    const controller = new AbortController();
    abortCurrent = () => controller.abort();

    try {
      const resp = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream",
          "Cache-Control": "no-cache",
        },
        signal: controller.signal,
      });

      if (resp.status === 401 || resp.status === 403) return;
      if (!resp.ok || !resp.body) {
        scheduleReconnect();
        return;
      }

      attempt = 0;
      if (hasConnectedBefore) notifyReconnect();
      hasConnectedBefore = true;

      const reader = resp.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (!disposed && !paused) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer = drainSseBuffer(buffer + decoder.decode(value, { stream: true }), notifyEvent);
      }

      if (!disposed && !paused) {
        scheduleReconnect();
      }
    } catch {
      if (!disposed && !paused) {
        scheduleReconnect();
      }
    }
  };

  const connectNativeXhr = (url: string, token: string) => {
    const xhr = new XMLHttpRequest();
    let lastIndex = 0;
    let buffer = "";
    let opened = false;
    let ended = false;

    abortCurrent = () => {
      ended = true;
      try {
        xhr.abort();
      } catch {
        // noop
      }
    };

    const handleDisconnect = (status: number) => {
      if (ended || disposed || paused) return;
      ended = true;
      if (status === 401 || status === 403) return;
      scheduleReconnect();
    };

    xhr.open("GET", url, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Accept", "text/event-stream");
    xhr.setRequestHeader("Cache-Control", "no-cache");

    xhr.onreadystatechange = () => {
      if (ended || disposed || paused) return;
      if (xhr.readyState === XMLHttpRequest.HEADERS_RECEIVED) {
        if (xhr.status === 401 || xhr.status === 403) {
          ended = true;
          xhr.abort();
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          opened = true;
          attempt = 0;
          if (hasConnectedBefore) notifyReconnect();
          hasConnectedBefore = true;
        }
      } else if (xhr.readyState === XMLHttpRequest.DONE) {
        handleDisconnect(xhr.status);
      }
    };

    xhr.onprogress = () => {
      if (ended || disposed || paused || !opened) return;
      const text = xhr.responseText ?? "";
      if (text.length <= lastIndex) return;
      const chunk = text.slice(lastIndex);
      lastIndex = text.length;
      buffer = drainSseBuffer(buffer + chunk, notifyEvent);
    };

    xhr.onerror = () => handleDisconnect(xhr.status);
    xhr.ontimeout = () => handleDisconnect(0);
    xhr.send();
  };

  const connect = async () => {
    if (disposed || paused) return;
    abortCurrent?.();
    abortCurrent = null;

    const token = await secureTokenStorage.getToken();
    if (!token || disposed || paused) return;

    const baseUrl = getActiveApiBaseUrl().replace(/\/+$/, "");
    const url = `${baseUrl}/extratos/usuario/${usuarioId}/stream`;

    if (Platform.OS === "web" && typeof ReadableStream !== "undefined") {
      await connectWeb(url, token);
    } else {
      connectNativeXhr(url, token);
    }
  };

  const appStateSub =
    Platform.OS === "web"
      ? null
      : AppState.addEventListener("change", (nextState: AppStateStatus) => {
          if (disposed) return;
          if (nextState === "active") {
            if (paused) {
              paused = false;
              attempt = 0;
              void connect();
            }
          } else {
            paused = true;
            clearRetry();
            abortCurrent?.();
            abortCurrent = null;
          }
        });

  void connect();

  return () => {
    disposed = true;
    clearRetry();
    abortCurrent?.();
    abortCurrent = null;
    appStateSub?.remove();
  };
}

/**
 * Compartilha uma única conexão SSE por `usuarioId` entre todas as telas/componentes
 * que usam `useExtratos()` (Home, TabBar e tela de Extratos).
 */
export function subscribeExtratoStream(
  usuarioId: number,
  callbacks: ExtratoStreamCallbacks,
): () => void {
  let shared = activeConnections.get(usuarioId);
  if (!shared) {
    const listeners = new Set<ExtratoStreamCallbacks>();
    const close = startConnection(usuarioId, listeners);
    shared = { listeners, close };
    activeConnections.set(usuarioId, shared);
  }

  shared.listeners.add(callbacks);

  return () => {
    const current = activeConnections.get(usuarioId);
    if (!current) return;
    current.listeners.delete(callbacks);
    if (current.listeners.size === 0) {
      current.close();
      activeConnections.delete(usuarioId);
    }
  };
}
