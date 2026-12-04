import type { ApiErrorCode, ApiErrorDetail, ApiErrorEnvelope } from '@casework/contracts';

const statusByCode: Record<ApiErrorCode, number> = {
  VALIDATION_FAILED: 400,
  NOT_FOUND: 404,
  VERSION_CONFLICT: 409,
  LOCK_REQUIRED: 423,
  INTERNAL: 500,
};

export class ApiException extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details: ApiErrorDetail[];

  constructor(code: ApiErrorCode, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.code = code;
    this.status = statusByCode[code];
    this.details = details;
  }

  toEnvelope(): ApiErrorEnvelope {
    return { error: { code: this.code, message: this.message, status: this.status, details: this.details } };
  }

  static notFound(what: string): ApiException {
    return new ApiException('NOT_FOUND', `${what} was not found`);
  }

  static versionConflict(): ApiException {
    return new ApiException('VERSION_CONFLICT', 'This record was changed by someone else. Reload to see the latest version.');
  }

  static lockRequired(): ApiException {
    return new ApiException('LOCK_REQUIRED', 'You need an active edit lock on this record to save changes.');
  }
}
