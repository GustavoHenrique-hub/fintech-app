// api.ts — instância única do axios usada por todos os serviços.
import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
} from "axios";
import { TOKEN_KEY } from "@/lib/constants";
import {
  type ApiTraceMeta,
  capturarOrigemChamada,
  criarTraceApi,
  logApiErro,
  logApiInicio,
  logApiSucesso,
} from "@/lib/logger";
import { storage } from "@/lib/storage";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthLogout?: boolean;
    __trace?: ApiTraceMeta;
  }
}

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

function anexarTrace(config?: AxiosRequestConfig): AxiosRequestConfig {
  if (config?.__trace) return config;
  const caller = capturarOrigemChamada();
  return {
    ...config,
    __trace: criarTraceApi(caller),
  };
}

// Captura a pilha síncrona ANTES da fila de Promises do Axios para saber exatamente
// qual serviço/tela disparou a requisição (ex.: GetTransacao.ts:15 <- use-transacoes.ts:22).
const origRequest = api.request.bind(api);
api.request = (<T = unknown, R = AxiosResponse<T>, D = unknown>(
  config: AxiosRequestConfig<D>,
): Promise<R> => origRequest<T, R, D>(anexarTrace(config))) as typeof api.request;

for (const metodo of ["get", "delete", "head", "options"] as const) {
  const original = api[metodo].bind(api);
  api[metodo] = (<T = unknown, R = AxiosResponse<T>, D = unknown>(
    url: string,
    config?: AxiosRequestConfig<D>,
  ): Promise<R> => original<T, R, D>(url, anexarTrace(config))) as (typeof api)[typeof metodo];
}

for (const metodo of ["post", "put", "patch", "postForm", "putForm", "patchForm"] as const) {
  const original = api[metodo].bind(api);
  api[metodo] = (<T = unknown, R = AxiosResponse<T>, D = unknown>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig<D>,
  ): Promise<R> => original<T, R, D>(url, data, anexarTrace(config))) as (typeof api)[typeof metodo];
}

// Injeta Bearer token + cabeçalhos de correlação (X-Request-Id e X-Client-Origin).
api.interceptors.request.use((config) => {
  const token = storage.getItem(TOKEN_KEY);
  if (token) config.headers["Authorization"] = `Bearer ${token}`;

  const trace = config.__trace ?? criarTraceApi();
  config.__trace = trace;
  config.headers["X-Request-Id"] = trace.reqId;
  config.headers["X-Client-Origin"] = trace.clientOrigin;

  logApiInicio(trace, config.method ?? "GET", config.url ?? "");
  return config;
});

// 401 → dispara evento global para o AuthProvider limpar a sessão e redirecionar
//       (exceto quando a requisição marca `skipAuthLogout: true`, ex.: confirmação de senha).
// 403 → notifica o app (sem permissão para o recurso).
api.interceptors.response.use(
  (response) => {
    logApiSucesso(
      response.config.__trace,
      response.status,
      response.config.method ?? "GET",
      response.config.url ?? "",
    );
    return response;
  },
  (error: AxiosError<{ error?: string; message?: string }>) => {
    const status = error?.response?.status;
    const msg = error?.response?.data?.error ?? error?.response?.data?.message ?? error?.message;
    logApiErro(
      error?.config?.__trace,
      status ?? error?.code ?? "NETWORK",
      error?.config?.method ?? "GET",
      error?.config?.url ?? "",
      msg,
    );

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
