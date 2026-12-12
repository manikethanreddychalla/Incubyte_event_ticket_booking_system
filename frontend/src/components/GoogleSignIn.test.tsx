import { screen } from '@testing-library/react';
import { vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { asha } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function setup(path: string) {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test.apps.googleusercontent.com');
  let callback: (result: { credential: string }) => void;
  const initialize = vi.fn((options) => {
    callback = options.callback;
  });
  vi.stubGlobal('google', {
    accounts: {
      id: {
        initialize,
        renderButton: (target: HTMLElement) => {
          const button = document.createElement('button');
          button.textContent = 'Continue with Google';
          button.onclick = () => callback({ credential: 'signed-token' });
          target.replaceChildren(button);
        },
      },
    },
  });
  server.use(http.get(API + '/api/events', () => HttpResponse.json({ events: [] })));
  return { ...renderApp(path), initialize };
}
it.each(['/login', '/register'])(
  'uses Google on %s and stores only the EVENTORA session',
  async (path) => {
    const { user, initialize } = setup(path);
    server.use(
      http.post(API + '/api/auth/google', async ({ request }) => {
        expect(await request.json()).toEqual({ credential: 'signed-token' });
        return HttpResponse.json({ user: asha, token: 'session' });
      }),
    );
    await user.click(await screen.findByText('Continue with Google'));
    expect(initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'test.apps.googleusercontent.com' }),
    );
    await screen.findByRole('heading', { name: 'Upcoming events' });
    expect(JSON.parse(localStorage.getItem('eventBooking.session')!)).toEqual({
      user: asha,
      token: 'session',
    });
  },
);
it('asks for an existing password before linking and shows refusal errors', async () => {
  const { user } = setup('/login');
  server.use(
    http.post(API + '/api/auth/google', async ({ request }) => {
      const body = (await request.json()) as { password?: string };
      if (!body.password)
        return HttpResponse.json(
          { error: { code: 'GOOGLE_LINK_REQUIRED', message: 'Verify ownership' } },
          { status: 409 },
        );
      expect(body).toEqual({ credential: 'signed-token', password: 'example' });
      return HttpResponse.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect password' } },
        { status: 401 },
      );
    }),
  );
  await user.click(await screen.findByText('Continue with Google'));
  await user.type(await screen.findByLabelText('Existing password'), 'example');
  await user.click(screen.getByRole('button', { name: 'Link Google account' }));
  await screen.findByText('Incorrect password');
  expect(localStorage.getItem('eventBooking.session')).toBeNull();
});
