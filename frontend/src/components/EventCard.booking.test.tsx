import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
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
});
