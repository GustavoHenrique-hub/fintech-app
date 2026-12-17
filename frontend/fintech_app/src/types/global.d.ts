// Declarações globais de tipo do app.
import type { AxiosError } from "axios";

/** Corpo de erro devolvido pelo GlobalExceptionHandler do backend. */
export interface ErroApi {
  error?: string;
  message?: string;
  status?: number;
  campos?: Record<string, string>;
}

declare module "@tanstack/react-query" {
  // Todo erro de query/mutation vem do axios: `err.response?.data?.error` fica tipado.
  interface Register {
    defaultError: AxiosError<ErroApi>;
  }
}

// Variáveis de ambiente lidas pelo Vite (prefixo VITE_).
declare global {
  interface ImportMetaEnv {
    readonly VITE_API_URL?: string;
  }
}
