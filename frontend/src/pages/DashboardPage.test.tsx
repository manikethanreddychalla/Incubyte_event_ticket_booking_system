import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { anEvent, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

const serveEvents = (events: unknown[]) =>
  server.use(http.get(`${API}/api/events`, () => HttpResponse.json({ events })));

describe('Dashboard', () => {
  beforeEach(() => storeSession(asha));

  it('shows a loading state, then each upcoming event as a card', async () => {
    serveEvents([
      anEvent({ name: 'Rock Night', venue: 'Gachibowli Stadium', category: 'CONCERT', startsAt: '2099-02-10T13:30:00.000Z', price: 1500, seatsAvailable: 12 }),
      anEvent({ name: 'DevConf', venue: 'HITEX', category: 'CONFERENCE', price: 2999.5, seatsAvailable: 1 }),
    ]);

    renderApp('/');

    expect(screen.getByRole('status')).toHaveTextContent(/loading events/i);
    const cards = await screen.findAllByRole('article');
    expect(cards).toHaveLength(2);
    const rock = within(cards[0]);
    expect(rock.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(rock.getByText('Gachibowli Stadium')).toBeInTheDocument();
    expect(rock.getByText('Concert')).toBeInTheDocument();
    expect(rock.getByText('10 Feb 2099, 7:00 pm')).toBeInTheDocument();
    expect(rock.getByText('₹1,500.00')).toBeInTheDocument();
    expect(rock.getByText('12 seats left')).toBeInTheDocument();
    expect(within(cards[1]).getByText('₹2,999.50')).toBeInTheDocument();
    expect(within(cards[1]).getByText('1 seat left')).toBeInTheDocument();
  });


  it('shows an empty state when nothing is coming up', async () => {
    serveEvents([]);

    renderApp('/');

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  it('shows an error with a retry when events fail to load', async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/api/events`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : HttpResponse.json({ events: [anEvent({ name: 'Second Try' })] });
      }),
    );
    const { user } = renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/i);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('heading', { name: 'Second Try' })).toBeInTheDocument();
  });

  it('sends you back to the login page when your session is rejected', async () => {
    server.use(
      http.get(`${API}/api/events`, () =>
        HttpResponse.json({ error: { code: 'ACCOUNT_NOT_FOUND', message: 'gone' } }, { status: 401 }),
      ),
    );

    renderApp('/');

    expect(await screen.findByRole('heading', { name: /log in/i })).toBeInTheDocument();
    expect(localStorage.getItem('eventBooking.session')).toBeNull();
  });
});
