import { screen, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { anEvent, asha, storeSession, type EventFixture } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

async function showCard(event: EventFixture) {
  server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events: [event] })));
  const utils = renderApp('/');
  const card = within(await screen.findByRole('article'));
  return { ...utils, card };
}

describe('booking from an event card', () => {
  beforeEach(() => storeSession(asha));
  it('books all 12 available seats and sends the full quantity', async () => {
    const event = anEvent({ id: 'full', seatsAvailable: 12, price: 25 });
    let sent;
    server.use(http.post(`${API}/api/events/full/book`, async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ booking: { id: 'all', tickets: 12, totalPrice: 300 } });
    }));
    const { user, card } = await showCard(event);
    await user.selectOptions(card.getByLabelText('Tickets'), '12');
    await user.click(card.getByRole('button', { name: 'Book' }));
    expect(within(screen.getByRole('dialog')).getByText('₹300.00')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    await screen.findByRole('dialog', { name: 'Booking confirmed' });
    expect(sent).toEqual({ tickets: 12 });
    expect(card.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('accepts large quantities without building thousands of options and rejects invalid counts', async () => {
    const { user, card } = await showCard(anEvent({ seatsAvailable: 50000 }));
    const input = card.getByRole('spinbutton', { name: 'Tickets' });
    const book = card.getByRole('button', { name: 'Book' });
    for (const value of ['0', '1.5', '50001']) {
      await user.clear(input);
      expect(book).toBeDisabled();
      await user.type(input, value);
      expect(book).toBeDisabled();
    }
    await user.clear(input);
    await user.type(input, '50000');
    await user.click(book);
    expect(within(screen.getByRole('dialog')).getByText('50000')).toBeVisible();
  });


  it('keeps the selected tickets and review open when debounced search returns the same event', async () => {
    const event = anEvent({ seatsAvailable: 5 });
    server.use(http.get(`${API}/api/events/search`, async () => {
      await delay(100);
      return HttpResponse.json({ events: [{ ...event, seatsAvailable: 4 }] });
    }));
    const { user, card } = await showCard(event);
    await user.selectOptions(card.getByLabelText(/tickets/i), '2');
    await user.click(screen.getByRole('button', { name: 'Concert' }));
    await user.click(card.getByRole('button', { name: 'Book' }));
    await screen.findByText('4 seats left', {}, { timeout: 3000 });
    const review = screen.getByRole('dialog', { name: 'Review booking' });
    expect(within(review).getByText('2')).toBeInTheDocument();
  });

  it('offers 1 up to the seats left, never more', async () => {
    const { card } = await showCard(anEvent({ seatsAvailable: 3 }));

    const picker = card.getByLabelText(/tickets/i);
    const options = within(picker).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['1', '2', '3']);
    expect(card.getByRole('button', { name: /book/i })).toBeEnabled();
  });

  it('disables booking when the event is sold out', async () => {
    const { card } = await showCard(anEvent({ seatsAvailable: 0 }));

    expect(card.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(card.queryByLabelText(/tickets/i)).not.toBeInTheDocument();
  });

  it('disables booking when the event has started', async () => {
    const { card } = await showCard(anEvent({ startsAt: '2000-01-01T00:00:00.000Z', seatsAvailable: 10 }));

    expect(card.getByRole('button', { name: /booking closed/i })).toBeDisabled();
  });


  it('books the chosen number of tickets, confirms it, and updates seats left', async () => {
    const event = anEvent({ id: 'e-rock', price: 1500, seatsAvailable: 12 });
    server.use(
      http.post(`${API}/api/events/e-rock/book`, async ({ request }) => {
        expect(await request.json()).toEqual({ tickets: 2 });
        return HttpResponse.json(
          { booking: { id: 'b1', eventId: 'e-rock', userId: asha.id, tickets: 2, totalPrice: 3000, status: 'CONFIRMED', bookedAt: '2026-12-11T10:00:00.000Z', cancelledAt: null } },
          { status: 201 },
        );
      }),
    );
    const { user, card } = await showCard(event);

    await user.selectOptions(card.getByLabelText(/tickets/i), '2');
    await user.click(card.getByRole('button', { name: /^book$/i }));
    await user.click(screen.getByRole('button', { name: /^confirm booking$/i }));

    const pass = await screen.findByRole('dialog', { name: /booking confirmed/i });
    expect(within(pass).getByRole('status')).toHaveTextContent('Booked 2 tickets for ₹3,000.00');
    expect(within(pass).getByRole('link', { name: /view my bookings/i })).toHaveAttribute('href', '/bookings');
    await user.click(within(pass).getByRole('button', { name: /continue exploring/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(card.getByText('10 seats left')).toBeInTheDocument();
  });


  it('allows reviewing and cancelling before sending a booking request', async () => {
    let calls = 0;
    server.use(http.post(`${API}/api/events/e-x/book`, () => { calls++; return HttpResponse.json({}, {status: 500}); }));
    const {user, card} = await showCard(anEvent({id: 'e-x', price: 1500, seatsAvailable: 4}));
    await user.selectOptions(card.getByLabelText(/tickets/i), '2');
    await user.click(card.getByRole('button', {name: /^book$/i}));
    const dialog = screen.getByRole('dialog', {name: /review booking/i});
    expect(within(dialog).getByText('₹3,000.00')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', {name: /cancel/i}));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toBe(0);
    expect(card.getByText('4 seats left')).toBeInTheDocument();
  });

  const refuse = (code: string, message: string) =>
    server.use(http.post(`${API}/api/events/e-x/book`, () => HttpResponse.json({ error: { code, message } }, { status: 409 })));

  it('explains SOLD_OUT and closes booking on the card', async () => {
    refuse('SOLD_OUT', 'This event is sold out');
    const { user, card } = await showCard(anEvent({ id: 'e-x', seatsAvailable: 4 }));

    await user.click(card.getByRole('button', { name: /^book$/i }));
    await user.click(screen.getByRole('button', { name: /^confirm booking$/i }));

    expect(await card.findByRole('alert')).toHaveTextContent('Sorry, this event just sold out.');
    expect(card.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('explains NOT_ENOUGH_SEATS and refreshes the seats left', async () => {
    refuse('NOT_ENOUGH_SEATS', 'Only 1 seats left for this event');
    let loads = 0;
    server.use(
      http.get(`${API}/api/events`, () => {
        loads += 1;
        return HttpResponse.json({ events: [anEvent({ id: 'e-x', seatsAvailable: loads === 1 ? 4 : 1 })] });
      }),
    );
    const { user } = renderApp('/');
    const card = within(await screen.findByRole('article'));

    await user.selectOptions(card.getByLabelText(/tickets/i), '3');
    await user.click(card.getByRole('button', { name: /^book$/i }));
    await user.click(screen.getByRole('button', { name: /^confirm booking$/i }));

    expect(await card.findByRole('alert')).toHaveTextContent('Not enough seats left: Only 1 seats left for this event. Choose fewer tickets.');
    expect(await card.findByText('1 seat left')).toBeInTheDocument();
    expect(within(card.getByLabelText(/tickets/i)).getAllByRole('option')).toHaveLength(1);
  });

  it('explains EVENT_STARTED and closes booking on the card', async () => {
    refuse('EVENT_STARTED', 'Bookings close when the event starts');
    const { user, card } = await showCard(anEvent({ id: 'e-x', seatsAvailable: 4 }));

    await user.click(card.getByRole('button', { name: /^book$/i }));
    await user.click(screen.getByRole('button', { name: /^confirm booking$/i }));

    expect(await card.findByRole('alert')).toHaveTextContent('This event has already started, so booking is closed.');
    expect(card.getByRole('button', { name: /booking closed/i })).toBeDisabled();
  });
});
