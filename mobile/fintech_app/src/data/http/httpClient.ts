import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { resolveApiBaseUrl } from "../../core/config/env";
import { API_LIMITS } from "../../core/constants/apiLimits";
import { AppError, type AppErrorCode } from "../../core/errors/AppError";
import { authEvents } from "../../core/events/authEvents";
import {
  type ApiTraceMeta,
  captureCallOrigin,
  createApiTrace,
  logApiError,
  logApiStart,
  logApiSuccess,
} from "../../core/logger/logger";
import { secureTokenStorage } from "../storage/secureTokenStorage";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthLogout?: boolean;
    __trace?: ApiTraceMeta;
  }
}

export function getActiveApiBaseUrl(): string {
  return resolveApiBaseUrl();
}

function mapStatusToCode(status?: number): AppErrorCode {
  switch (status) {
    case 400:
      return "VALIDATION";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 413:
      return "PAYLOAD_TOO_LARGE";
    case 429:
      return "RATE_LIMITED";
    case 503:
      return "SERVICE_UNAVAILABLE";
    default:
      return "UNKNOWN";
  }
}

function normalizeAxiosError(error: AxiosError<{ error?: string; message?: string }>): AppError {
  if (error.code === "ECONNABORTED") {
    return new AppError("O servidor demorou para responder. Tente novamente.", {
      code: "TIMEOUT",
    });
  }

  if (!error.response) {
    return new AppError(
      "Sem conexão com o servidor FinSight. Verifique se o backend está no ar e confira a URL da API.",
      { code: "NETWORK_ERROR" },
    );
  }

  const { status, data, headers } = error.response;
  const backendMsg = data?.error || data?.message;
  const retryAfterRaw = headers?.["retry-after"];
  const retryAfterSeconds = retryAfterRaw ? Number.parseInt(String(retryAfterRaw), 10) : undefined;

  if (status === 429) {
    const tempo = retryAfterSeconds ? ` Aguarde ${retryAfterSeconds}s.` : "";
    return new AppError(backendMsg || `Muitas tentativas.${tempo}`, {
      code: "RATE_LIMITED",
      status,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
    });
  }

  const fallbackByStatus: Record<number, string> = {
    400: "Dados inválidos. Revise os campos informados.",
    401: "Sua sessão expirou. Entre novamente.",
    403: "Você não tem permissão para esta ação.",
    404: "Registro não encontrado.",
    409: "Conflito com um registro já existente.",
    413: "Arquivo maior do que o limite de 10 MB.",
    503: "Serviço temporariamente indisponível.",
  };

  return new AppError(backendMsg || fallbackByStatus[status] || "Erro ao comunicar com o servidor.", {
    code: mapStatusToCode(status),
    status,
  });
}

function attachTrace<D>(config?: AxiosRequestConfig<D>): AxiosRequestConfig<D> {
  if (config?.__trace) return config;
  const caller = captureCallOrigin();
  return {
    ...config,
    __trace: createApiTrace(caller),
  };
}

export function createHttpClient(): AxiosInstance {
  const client = axios.create({
    timeout: API_LIMITS.DEFAULT_TIMEOUT_MS,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  // Captura a origem síncrona da chamada antes da fila de Promises do Axios.
  const origRequest = client.request.bind(client);
  client.request = ((config: AxiosRequestConfig) =>
    origRequest(attachTrace(config))) as typeof client.request;

  for (const method of ["get", "delete", "head", "options"] as const) {
    const original = client[method].bind(client);
    client[method] = ((url: string, config?: AxiosRequestConfig) =>
      original(url, attachTrace(config))) as (typeof client)[typeof method];
  }

  for (const method of ["post", "put", "patch", "postForm", "putForm", "patchForm"] as const) {
    const original = client[method].bind(client);
    client[method] = ((url: string, data?: unknown, config?: AxiosRequestConfig) =>
      original(url, data, attachTrace(config))) as (typeof client)[typeof method];
  }

  client.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    config.baseURL = getActiveApiBaseUrl();
    const token = await secureTokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const trace = config.__trace ?? createApiTrace();
    config.__trace = trace;
    config.headers["X-Request-Id"] = trace.reqId;
    config.headers["X-Client-Origin"] = trace.clientOrigin;

    logApiStart(trace, config.method ?? "GET", config.url ?? "");
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      logApiSuccess(
        response.config.__trace,
        response.status,
        response.config.method ?? "GET",
        response.config.url ?? "",
      );
      return response;
    },
    async (rawError: AxiosError<{ error?: string; message?: string }>) => {
      const appError = normalizeAxiosError(rawError);
      const skipAuthLogout = rawError.config?.skipAuthLogout === true;

      logApiError(
        rawError.config?.__trace,
        appError.status ?? "NETWORK",
        appError.code,
        rawError.config?.method ?? "GET",
        rawError.config?.url ?? "",
      );

      if (appError.isUnauthorized && !skipAuthLogout) {
        await secureTokenStorage.clearAuth();
        authEvents.emit("auth:logout", appError.message);
      }

      return Promise.reject(appError);
    },
  );

  return client;
}

export const httpClient = createHttpClient();
