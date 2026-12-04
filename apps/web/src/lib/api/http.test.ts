import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from './api-error';
import { apiRequest } from './http';

const schema = z.object({ id: z.string() });

function respond(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('returns data validated against the contract', async () => {
    respond(200, { id: 'CASE-1001', extra: true });
    await expect(apiRequest('/cases/CASE-1001', { schema })).resolves.toEqual({ id: 'CASE-1001' });
  });

  it('turns the standard error envelope into a typed ApiError', async () => {
    respond(409, { error: { code: 'VERSION_CONFLICT', message: 'Changed by someone else', status: 409, details: [] } });
    const error = await apiRequest('/cases/CASE-1001', { schema }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'VERSION_CONFLICT', status: 409, message: 'Changed by someone else' });
  });

  it('flags responses that break the contract', async () => {
    respond(200, { id: 42 });
    await expect(apiRequest('/cases/x', { schema })).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });

  it('flags non-envelope error bodies', async () => {
    respond(502, '<html>Bad gateway</html>');
    await expect(apiRequest('/cases/x', { schema })).rejects.toMatchObject({ code: 'BAD_RESPONSE', status: 502 });
  });

  it('reports network failures distinctly', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(apiRequest('/cases', { schema })).rejects.toMatchObject({ code: 'NETWORK', status: 0 });
  });

  it('sends JSON bodies and extra headers', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: 'a' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await apiRequest('/cases', { method: 'POST', body: { title: 't' }, headers: { 'x-lock-token': 'abc' }, schema });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/cases',
      expect.objectContaining({
        method: 'POST',
        body: '{"title":"t"}',
        headers: expect.objectContaining({ 'Content-Type': 'application/json', 'x-lock-token': 'abc' }),
      }),
    );
  });
});
