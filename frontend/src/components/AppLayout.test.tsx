import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { admin, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

describe('navbar', () => {
  beforeEach(() =>
    server.use(
      http.get(`${API}/api/events`, () => HttpResponse.json({ events: [] })),
      http.get(`${API}/api/bookings/me`, () => HttpResponse.json({ bookings: [] })),
    ),
  );

  it('shows a user their name and links to Dashboard and My Bookings, without admin links', async () => {
    storeSession(asha);

    renderApp('/');

    const nav = within(await screen.findByRole('navigation', { name: /main/i }));
    expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(nav.getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings');
    expect(nav.queryByRole('link', { name: 'Backstage' })).not.toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(screen.queryByText('Administrator', { selector: '[data-role-badge]' })).not.toBeInTheDocument();
  });


  it('shows admins an Admin link and an admin role badge', async () => {
    storeSession(admin);

    renderApp('/');

    const nav = within(await screen.findByRole('navigation', { name: /main/i }));
    expect(nav.getByRole('link', { name: 'Backstage' })).toHaveAttribute('href', '/admin');
    expect(screen.getByText('Administrator', { selector: '[data-role-badge]' })).toBeInTheDocument();
  });


  it('logs out back to the login page', async () => {
    storeSession(asha);
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: /account/i }));
    await user.click(await screen.findByRole('button', { name: /log out/i }));

    expect(await screen.findByRole('heading', { name: /log in/i })).toBeInTheDocument();
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });


  it('collapses the links behind a menu button on small screens', async () => {
    storeSession(asha);
    const { user } = renderApp('/');
    const toggle = await screen.findByRole('button', { name: /menu/i });
    const nav = screen.getByRole('navigation', { name: /main/i });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', nav.id);
    expect(nav).toHaveClass('hidden');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(nav).not.toHaveClass('hidden');

    await user.click(within(nav).getByRole('link', { name: 'My Bookings' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
