import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { admin, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

describe('navbar', () => {
  beforeEach(() => server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events: [] }))));

  it('shows a user their name and links to Dashboard and My Bookings, without admin links', async () => {
    storeSession(asha);

    renderApp('/');

    const nav = within(await screen.findByRole('navigation', { name: /main/i }));
    expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(nav.getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings');
    expect(nav.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(screen.queryByText('Admin', { selector: '[data-role-badge]' })).not.toBeInTheDocument();
  });


  it('shows admins an Admin link and an admin role badge', async () => {
    storeSession(admin);

    renderApp('/');

    const nav = within(await screen.findByRole('navigation', { name: /main/i }));
    expect(nav.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
    expect(screen.getByText('Admin', { selector: '[data-role-badge]' })).toBeInTheDocument();
  });


  it('logs out back to the login page', async () => {
    storeSession(asha);
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: /log out/i }));

    expect(await screen.findByRole('heading', { name: /log in/i })).toBeInTheDocument();
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });
});
