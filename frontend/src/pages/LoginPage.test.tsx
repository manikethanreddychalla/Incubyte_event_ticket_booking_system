import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { asha } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

describe('Login page', () => {
  it('validates the form before calling the server', async () => {
    const { user } = renderApp('/login');

    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
  });


  it('shows the server message when the credentials are wrong, and stays logged out', async () => {
    server.use(
      http.post(`${API}/api/auth/login`, () =>
        HttpResponse.json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } }, { status: 401 }),
      ),
    );
    const { user } = renderApp('/login');

    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });

  it('logs in and lands on the dashboard', async () => {
    server.use(
      http.post(`${API}/api/auth/login`, () => HttpResponse.json({ token: 'tok', user: asha })),
      http.get(`${API}/api/events`, () => HttpResponse.json({ events: [] })),
    );
    const { user } = renderApp('/login');

    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'sup3rsecret');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
  });
});
