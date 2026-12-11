import { http, HttpResponse } from 'msw';
import { API, server } from '../test/server';
import { ApiError, createApiClient } from './client';

describe('api client', () => {
  it('sends the bearer token and returns the parsed JSON body', async () => {
    let seenAuth: string | null = null;
    server.use(
      http.get(`${API}/api/events`, ({ request }) => {
        seenAuth = request.headers.get('Authorization');
        return HttpResponse.json({ events: [] });
      }),
    );
    const api = createApiClient({ baseUrl: API, getToken: () => 'tok-123', onUnauthorized: vi.fn() });

    const body = await api.get('/api/events');

    expect(seenAuth).toBe('Bearer tok-123');
    expect(body).toEqual({ events: [] });
  });


  it('throws an ApiError carrying the server code and message', async () => {
    server.use(
      http.post(`${API}/api/events/e1/book`, () =>
        HttpResponse.json({ error: { code: 'SOLD_OUT', message: 'This event is sold out' } }, { status: 409 }),
      ),
    );
    const api = createApiClient({ baseUrl: API, getToken: () => 't', onUnauthorized: vi.fn() });

    const err = await api.post('/api/events/e1/book', { tickets: 1 }).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, code: 'SOLD_OUT', message: 'This event is sold out' });
  });

  it('calls onUnauthorized and throws when the server answers 401', async () => {
    server.use(
      http.get(`${API}/api/bookings/me`, () =>
        HttpResponse.json({ error: { code: 'TOKEN_EXPIRED', message: 'Authentication token has expired' } }, { status: 401 }),
      ),
    );
    const onUnauthorized = vi.fn();
    const api = createApiClient({ baseUrl: API, getToken: () => 'old', onUnauthorized });

    await expect(api.get('/api/bookings/me')).rejects.toMatchObject({ status: 401, code: 'TOKEN_EXPIRED' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('throws a NETWORK_ERROR ApiError when the server cannot be reached', async () => {
    server.use(http.get(`${API}/api/events`, () => HttpResponse.error()));
    const api = createApiClient({ baseUrl: API, getToken: () => null, onUnauthorized: vi.fn() });

    await expect(api.get('/api/events')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
