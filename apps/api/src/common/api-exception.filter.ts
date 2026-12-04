import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { ApiErrorEnvelope } from '@casework/contracts';
import type { Response } from 'express';
import { ApiException } from './api-exception.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') return;
    const response = host.switchToHttp().getResponse<Response>();
    const envelope = this.toEnvelope(exception);
    response.status(envelope.error.status).json(envelope);
  }

  private toEnvelope(exception: unknown): ApiErrorEnvelope {
    if (exception instanceof ApiException) return exception.toEnvelope();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (status === 404) return new ApiException('NOT_FOUND', 'Route was not found').toEnvelope();
      if (status < 500) {
        return { error: { code: 'VALIDATION_FAILED', message: exception.message, status, details: [] } };
      }
    }
    this.logger.error(exception);
    return new ApiException('INTERNAL', 'Unexpected server error').toEnvelope();
  }
}
