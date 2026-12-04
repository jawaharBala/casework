import type { ApiErrorCode, ApiErrorDetail } from '@casework/contracts';

export type ClientErrorCode = ApiErrorCode | 'NETWORK' | 'BAD_RESPONSE';

export class ApiError extends Error {
  readonly code: ClientErrorCode;
  readonly status: number;
  readonly details: readonly ApiErrorDetail[];

  constructor(code: ClientErrorCode, message: string, status: number, details: readonly ApiErrorDetail[] = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isApiError(value: unknown, code?: ClientErrorCode): value is ApiError {
  return value instanceof ApiError && (code === undefined || value.code === code);
}

export function errorMessage(value: unknown): string {
  if (value instanceof ApiError) return value.message;
  if (value instanceof Error) return value.message;
  return 'Something went wrong';
}
