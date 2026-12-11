import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { asha, admin, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { AuthProvider, useAuth } from './AuthContext';

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider baseUrl={API}>{children}</AuthProvider>;

describe('AuthContext', () => {
  it('logs in, keeps the session in localStorage, and exposes the user and role', async () => {
    server.use(
      http.post(`${API}/api/auth/login`, async ({ request }) => {
        expect(await request.json()).toEqual({ email: 'admin@example.com', password: 'sup3rsecret' });
        return HttpResponse.json({ token: 'tok-new', user: admin });
      }),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(() => result.current.login('admin@example.com', 'sup3rsecret'));

    expect(result.current.user).toEqual(admin);
    expect(result.current.isAdmin).toBe(true);
    expect(JSON.parse(localStorage.getItem('eventBooking.session')!)).toEqual({ token: 'tok-new', user: admin });
  });

  it('restores a stored session on load', () => {
    storeSession(asha);

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toEqual(asha);
    expect(result.current.isAdmin).toBe(false);
  });

  it('logs out: clears the user and the stored session', () => {
    storeSession(asha);
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.logout());

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });

  it('logs out when an authenticated request comes back 401', async () => {
    storeSession(asha, 'tok-expired');
    server.use(
      http.get(`${API}/api/bookings/me`, () =>
        HttpResponse.json({ error: { code: 'TOKEN_EXPIRED', message: 'expired' } }, { status: 401 }),
      ),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(() => result.current.api.get('/api/bookings/me').catch(() => undefined));

    await waitFor(() => expect(result.current.user).toBeNull());
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });
  it('clears malformed or structurally corrupt stored sessions without crashing', () => {
    for (const corrupt of ['not json', '{}', '{"token":123,"user":null}', '{"token":"abc","user":{"role":"ADMIN"}}']) {
      localStorage.setItem('eventBooking.session', corrupt);
      const { result, unmount } = renderHook(() => useAuth(), { wrapper });
      expect(result.current.user).toBeNull();
      expect(result.current.isAdmin).toBe(false);
      expect(localStorage.getItem('eventBooking.session')).toBeNull();
      unmount();
    }
  });

});