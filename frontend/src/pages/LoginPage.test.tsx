import { screen } from '@testing-library/react';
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
});
