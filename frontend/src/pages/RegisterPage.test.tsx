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
});
