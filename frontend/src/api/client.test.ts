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
});
