import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { asha } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

async function fillForm(user: ReturnType<typeof renderApp>['user'], values: { name?: string; email?: string; password?: string }) {
  if (values.name) await user.type(screen.getByLabelText(/name/i), values.name);
  if (values.email) await user.type(screen.getByLabelText(/email/i), values.email);
  if (values.password) await user.type(screen.getByLabelText(/password/i), values.password);
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

describe('Register page', () => {
  it('validates name, email and a password of at least 8 characters', async () => {
    const { user } = renderApp('/register');

    await fillForm(user, { email: 'bad', password: 'short' });

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
  });


  it('shows the server message when the email is already registered', async () => {
    server.use(
      http.post(`${API}/api/auth/register`, () =>
        HttpResponse.json({ error: { code: 'EMAIL_TAKEN', message: 'That email is already registered' } }, { status: 409 }),
      ),
    );
    const { user } = renderApp('/register');

    await fillForm(user, { name: 'Asha', email: 'asha@example.com', password: 'sup3rsecret' });

    expect(await screen.findByRole('alert')).toHaveTextContent('That email is already registered');
  });

  it('creates the account, signs in, and lands on the dashboard', async () => {
    const calls: string[] = [];
    server.use(
      http.post(`${API}/api/auth/register`, async ({ request }) => {
        calls.push('register');
        expect(await request.json()).toEqual({ name: 'Asha', email: 'asha@example.com', password: 'sup3rsecret' });
        return HttpResponse.json({ user: asha }, { status: 201 });
      }),
      http.post(`${API}/api/auth/login`, () => {
        calls.push('login');
        return HttpResponse.json({ token: 'tok', user: asha });
      }),
      http.get(`${API}/api/events`, () => HttpResponse.json({ events: [] })),
    );
    const { user } = renderApp('/register');

    await fillForm(user, { name: 'Asha', email: 'asha@example.com', password: 'sup3rsecret' });

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(calls).toEqual(['register', 'login']);
  });
});
