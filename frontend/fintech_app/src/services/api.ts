// api.js — instância única do axios usada por todos os serviços.
import axios, { type AxiosError, type AxiosResponse } from "axios";
import { TOKEN_KEY } from "@/lib/constants";
import { storage } from "@/lib/storage";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthLogout?: boolean;
  }
}

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

// Injeta Bearer token em todas as requisições autenticadas.
api.interceptors.request.use((config) => {
  const token = storage.getItem(TOKEN_KEY);
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

// 401 → dispara evento global para o AuthProvider limpar a sessão e redirecionar
//       (exceto quando a requisição marca `skipAuthLogout: true`, ex.: confirmação de senha).
// 403 → notifica o app (sem permissão para o recurso).
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error?.response?.status;
    if (status === 401 && !error?.config?.skipAuthLogout) {
      window.dispatchEvent(new CustomEvent("auth:logout"));
    }
    if (status === 403) window.dispatchEvent(new CustomEvent("auth:forbidden"));
    return Promise.reject(error);
  },
);

/** Espera a requisição e devolve só o corpo da resposta, já tipado. */
export const apiUnwrap = async <T>(promise: Promise<AxiosResponse<T>>): Promise<T> => (await promise).data;

export default api;
