import { apiErrorEnvelopeSchema } from '@casework/contracts';
import type { z } from 'zod';
import { ApiError } from './api-error';

export const API_BASE = '/api';

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions<S extends z.ZodType> {
  method?: Method;
  body?: unknown;
  headers?: Record<string, string>;
  schema: S;
  signal?: AbortSignal;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toApiError(response: Response, payload: unknown): ApiError {
  const parsed = apiErrorEnvelopeSchema.safeParse(payload);
  if (parsed.success) {
    const { code, message, status, details } = parsed.data.error;
    return new ApiError(code, message, status, details);
  }
  return new ApiError('BAD_RESPONSE', `Unexpected ${response.status} response from server`, response.status);
}

export async function apiRequest<S extends z.ZodType>(path: string, options: RequestOptions<S>): Promise<z.infer<S>> {
  const { method = 'GET', body, headers, schema, signal } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError('NETWORK', 'Could not reach the server', 0);
  }

  const payload = await readJson(response);
  if (!response.ok) throw toApiError(response, payload);

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError('BAD_RESPONSE', 'Server response did not match the expected contract', response.status);
  }
  return parsed.data;
}
