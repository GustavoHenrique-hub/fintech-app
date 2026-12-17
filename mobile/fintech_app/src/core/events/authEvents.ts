type AuthEventName = "auth:logout" | "auth:forbidden";
type AuthEventListener = (reason?: string) => void;

const listeners: Record<AuthEventName, Set<AuthEventListener>> = {
  "auth:logout": new Set(),
  "auth:forbidden": new Set(),
};

export const authEvents = {
  on(event: AuthEventName, listener: AuthEventListener): () => void {
    listeners[event].add(listener);
    return () => {
      listeners[event].delete(listener);
    };
  },
  emit(event: AuthEventName, reason?: string): void {
    listeners[event].forEach((listener) => {
      try {
        listener(reason);
      } catch {
        // Ignore listener errors to avoid cascading failures
      }
    });
  },
};
