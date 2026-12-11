import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { admin, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

const noEvents = () => server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events: [] })));

describe('route guards', () => {
  it('sends signed-out visitors to the login page', async () => {
    renderApp('/');

    expect(await screen.findByRole('heading', { name: /log in/i })).toBeInTheDocument();
  });

  it('keeps regular users out of admin pages', async () => {
    storeSession(asha);
    noEvents();

    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('lets admins into admin pages', async () => {
    storeSession(admin);
    noEvents();

    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });

  it('returns to the page you asked for after logging in', async () => {
    server.use(http.post(`${API}/api/auth/login`, () => HttpResponse.json({ token: 'tok', user: admin })));
    noEvents();
    const { user } = renderApp('/admin');

    await user.type(await screen.findByLabelText(/email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'sup3rsecret');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });
});
