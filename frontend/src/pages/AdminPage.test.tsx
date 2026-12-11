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


  describe('creating an event', () => {
    async function openCreateForm() {
      serveEvents([]);
      const utils = renderApp('/admin');
      await utils.user.click(await screen.findByRole('button', { name: /new event/i }));
      return { ...utils, form: within(screen.getByRole('dialog', { name: /new event/i })) };
    }

    it('validates with the same rules as the API before submitting', async () => {
      const { user, form } = await openCreateForm();

      await user.click(form.getByRole('button', { name: /create event/i }));
      for (const message of ['Code is required', 'Name is required', 'Venue is required', 'Choose a category', 'Start date and time is required', 'Price is required', 'Seats is required']) {
        expect(form.getByText(message)).toBeInTheDocument();
      }

      await user.type(form.getByLabelText(/price/i), '10.555');
      await user.type(form.getByLabelText(/seats/i), '2.5');
      await user.type(form.getByLabelText(/starts at/i), '2000-01-01T10:00');
      await user.click(form.getByRole('button', { name: /create event/i }));

      expect(form.getByText('Price must be 0 or more, with at most 2 decimal places')).toBeInTheDocument();
      expect(form.getByText('Seats must be a whole number, 0 or more')).toBeInTheDocument();
      expect(form.getByText('Start must be in the future')).toBeInTheDocument();
    });
  });
});
