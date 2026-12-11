import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { admin, anEvent, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

const serveEvents = (events: unknown[]) =>
  server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events })));

async function rowFor(name: string) {
  const cell = await screen.findByRole('rowheader', { name });
  return within(cell.closest('tr')!);
}

describe('Admin page', () => {
  beforeEach(() => storeSession(admin));

  it('lists events in a table with their details and actions', async () => {
    serveEvents([
      anEvent({ code: 'ROCK-1', name: 'Rock Night', venue: 'HITEX', category: 'CONCERT', startsAt: '2099-02-10T13:30:00.000Z', price: 1500, seatsAvailable: 12 }),
    ]);

    renderApp('/admin');

    const row = await rowFor('Rock Night');
    for (const text of ['ROCK-1', 'HITEX', 'Concert', '10 Feb 2099, 7:00 pm', '₹1,500.00', '12']) {
      expect(row.getByText(text)).toBeInTheDocument();
    }
    for (const action of [/edit/i, /add seats/i, /delete/i]) {
      expect(row.getByRole('button', { name: action })).toBeInTheDocument();
    }
  });
});
