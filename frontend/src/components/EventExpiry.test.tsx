import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { aBooking, anEvent } from '../test/fixtures';
import { EventCard } from './EventCard';
import { BookingRow } from './BookingRow';

const delay = 30 * 86400000; // Longer than the largest browser timeout.
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function renderTickets(startsAt: string) {
  return (
    <MemoryRouter>
      <AuthProvider baseUrl="http://api.test">
        <EventCard event={anEvent({ startsAt })} />
        <BookingRow booking={{ ...aBooking({}, { startsAt }), status: 'CONFIRMED' }} />
      </AuthProvider>
    </MemoryRouter>
  );
}

it.each(['Book', 'Cancel booking'])('expires an open %s dialog exactly at the start', (name) => {
  render(renderTickets(new Date(Date.now() + delay).toISOString()));
  const role = name === 'Book' ? 'dialog' : 'alertdialog';
  fireEvent.click(screen.getByRole('button', { name }));
  act(() => { vi.advanceTimersByTime(delay - 1); });
  expect(screen.getByRole(role)).toBeVisible();
  act(() => { vi.advanceTimersByTime(1); });
  expect(screen.queryByRole(role)).toBeNull();
  expect(screen.getByRole('button', { name: 'Booking closed' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Cancel booking' })).toBeNull();
});

it('reschedules when the event is moved, then cleans up when unmounted', () => {
  const now = Date.now();
  const view = render(renderTickets(new Date(now + 1000).toISOString()));
  view.rerender(renderTickets(new Date(now + 2000).toISOString()));
  act(() => { vi.advanceTimersByTime(1000); });
  expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
  act(() => { vi.advanceTimersByTime(1000); });
  expect(screen.getByRole('button', { name: 'Booking closed' })).toBeDisabled();
  view.rerender(renderTickets(new Date(now + 4000).toISOString()));
  expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
