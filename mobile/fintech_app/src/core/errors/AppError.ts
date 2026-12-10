export type AppErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "UNKNOWN";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status?: number;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    options?: {
      code?: AppErrorCode;
      status?: number;
      retryAfterSeconds?: number;
    },
  ) {
    super(message);
    this.name = "AppError";
    this.code = options?.code ?? "UNKNOWN";
    this.status = options?.status;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }

  get isUnauthorized(): boolean {
    return this.code === "UNAUTHORIZED" || this.status === 401;
  }

  get isNetwork(): boolean {
    return this.code === "NETWORK_ERROR" || this.code === "TIMEOUT";
  }
}

export function getErrorMessage(error: unknown, fallback = "Algo deu errado. Tente novamente."): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
