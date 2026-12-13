import { screen, within, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { aBooking, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

const serveBookings = (bookings: unknown[]) =>
  server.use(http.get(`${API}/api/bookings/me`, () => HttpResponse.json({ bookings })));

describe('My Bookings page', () => {
  beforeEach(() => storeSession(asha));

  it('lists my bookings newest first with event, date, tickets, total, booked at and status', async () => {
    serveBookings([
      aBooking({ bookedAt: '2026-11-01T04:30:00.000Z', status: 'CANCELLED', cancelledAt: '2026-11-02T04:30:00.000Z' }, { name: 'Older Show' }),
      aBooking(
        { tickets: 3, totalPrice: 4500, bookedAt: '2026-12-05T10:15:00.000Z' },
        { name: 'Rock Night', startsAt: '2099-02-10T13:30:00.000Z' },
      ),
    ]);

    renderApp('/bookings');

    expect(screen.getByRole('status')).toHaveTextContent(/loading your bookings/i);
    const rows = await screen.findAllByRole('article');
    expect(rows.map((r) => within(r).getByRole('heading').textContent)).toEqual(['Rock Night', 'Older Show']);
    const rock = within(rows[0]);
    expect(rock.getByText('10 Feb 2099, 7:00 pm')).toBeInTheDocument();
    expect(rock.getByText('3 tickets')).toBeInTheDocument();
    expect(rock.getByText('₹4,500.00')).toBeInTheDocument();
    expect(rock.getByText('5 Dec 2026, 3:45 pm')).toBeInTheDocument();
    expect(rock.getByText('Confirmed')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Cancelled')).toBeInTheDocument();
  });


  it('filters the wallet by booking status', async () => {
    serveBookings([aBooking({id:'b1'}, {name:'Active Show'}), aBooking({id:'b2',status:'CANCELLED'}, {name:'Cancelled Show'})]);
    const {user} = renderApp('/bookings');
    await screen.findByRole('heading', {name:'Active Show'});
    await user.click(screen.getByRole('button', {name:/^cancelled 1$/i}));
    expect(screen.queryByRole('heading', {name:'Active Show'})).not.toBeInTheDocument();
    expect(screen.getByRole('heading', {name:'Cancelled Show'})).toBeInTheDocument();
    await user.click(screen.getByRole('button', {name:/^confirmed 1$/i}));
    expect(screen.getByRole('heading', {name:'Active Show'})).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name:'Cancelled Show'})).not.toBeInTheDocument();
  });

  it('shows an empty state with a way to the events', async () => {
    serveBookings([]);

    renderApp('/bookings');

    expect(await screen.findByText(/you haven't booked anything yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });


  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    serveBookings([
      aBooking({ bookedAt: '2026-12-03T00:00:00.000Z' }, { name: 'Upcoming' }),
      aBooking({ bookedAt: '2026-12-02T00:00:00.000Z', status: 'CANCELLED' }, { name: 'Already Cancelled' }),
      aBooking({ bookedAt: '2026-12-01T00:00:00.000Z' }, { name: 'Started', startsAt: '2000-01-01T00:00:00.000Z' }),
    ]);

    renderApp('/bookings');

    const [upcoming, started, cancelled] = await screen.findAllByRole('article');
    expect(within(started).getByRole('heading', {name: 'Started'})).toBeInTheDocument();
    expect(within(cancelled).getByRole('heading', {name: 'Already Cancelled'})).toBeInTheDocument();
    expect(within(upcoming).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(within(cancelled).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(started).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(started).getByText(/event has started/i)).toBeInTheDocument();
  });


  it('asks for confirmation before cancelling, and backing out changes nothing', async () => {
    serveBookings([aBooking({ tickets: 2 }, { name: 'Rock Night' })]);
    const { user } = renderApp('/bookings');
    const row = within(await screen.findByRole('article'));

    await user.click(row.getByRole('button', { name: /cancel booking/i }));
    const dialog = screen.getByRole('alertdialog', { name: /cancel this booking/i });
    expect(dialog).toHaveTextContent('Cancel 2 tickets for Rock Night? Your seats go back on sale.');

    await user.click(within(dialog).getByRole('button', { name: /keep booking/i }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(row.getByText('Confirmed')).toBeInTheDocument();
  });


  it('cancels after confirmation and shows the row as Cancelled', async () => {
    const booking = aBooking({ id: 'b-rock' }, { name: 'Rock Night' });
    serveBookings([booking]);
    server.use(
      http.post(`${API}/api/bookings/b-rock/cancel`, () =>
        HttpResponse.json({ booking: { ...booking, event: undefined, status: 'CANCELLED', cancelledAt: '2026-12-11T10:00:00.000Z' } }),
      ),
    );
    const { user } = renderApp('/bookings');
    const row = within(await screen.findByRole('article'));

    await user.click(row.getByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /yes, cancel/i }));

    expect(await row.findByText('Cancelled')).toBeInTheDocument();
    expect(row.getByRole('status')).toHaveTextContent('Booking cancelled. Your seats are back on sale.');
    expect(row.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });


  const refuseCancel = (code: string, message: string) =>
    server.use(
      http.post(`${API}/api/bookings/b-x/cancel`, () => HttpResponse.json({ error: { code, message } }, { status: 409 })),
    );

  async function confirmCancel() {
    serveBookings([aBooking({ id: 'b-x' }, { name: 'Rock Night' })]);
    const utils = renderApp('/bookings');
    const row = within(await screen.findByRole('article'));
    await utils.user.click(row.getByRole('button', { name: /cancel booking/i }));
    await utils.user.click(screen.getByRole('button', { name: /yes, cancel/i }));
    return row;
  }

  it('explains ALREADY_CANCELLED and shows the row as Cancelled', async () => {
    refuseCancel('ALREADY_CANCELLED', 'This booking is already cancelled');

    const row = await confirmCancel();

    expect(await row.findByRole('alert')).toHaveTextContent('This booking was already cancelled, so nothing changed.');
    expect(row.getByText('Cancelled')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });


  it('explains EVENT_STARTED and removes the Cancel button', async () => {
    refuseCancel('EVENT_STARTED', 'Cancellations close when the event starts');

    const row = await confirmCancel();

    expect(await row.findByRole('alert')).toHaveTextContent('The event has started, so this booking can no longer be cancelled.');
    expect(row.getByText('Confirmed')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
  it('shows a load error and retries My Bookings', async () => {
    let attempts = 0;
    server.use(http.get(`${API}/api/bookings/me`, () => {
      attempts++;
      return attempts === 1
        ? HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Unable to load bookings' } }, { status: 500 })
        : HttpResponse.json({ bookings: [aBooking({}, { name: 'Recovered Show' })] });
    }));
    const { user } = renderApp('/bookings');
    expect(await screen.findByText('Unable to load bookings')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { name: 'Recovered Show' })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('closes the cancel confirmation on Escape without cancelling', async () => {
    serveBookings([aBooking({}, { name: 'Rock Night' })]);
    const { user } = renderApp('/bookings');
    await user.click(within(await screen.findByRole('article')).getByRole('button', { name: /cancel booking/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(within(screen.getByRole('article')).getByText('Confirmed')).toBeInTheDocument();
  });

});
it('separates time groups and offers PDFs only for active tickets', async () => {
  storeSession(asha);
  serveBookings([aBooking({id:'ref-42'}, {name:'New show'}),aBooking({}, {name:'Old show',startsAt:'2020-01-01T00:00:00Z'}),aBooking({status:'CANCELLED'})]);
  const {user}=renderApp('/bookings');
  await screen.findByText(/ref-42/);
  expect(screen.getAllByRole('button',{name:/download pdf/i})).toHaveLength(1);
  await user.click(screen.getByRole('button',{name:'Past 1'}));
  expect(screen.getByRole('article')).toHaveTextContent('Old show');
  expect(screen.queryByRole('button',{name:/download pdf/i})).toBeNull();
  await user.click(screen.getByRole('button',{name:'Upcoming 1'}));
  expect(screen.getByRole('article')).toHaveTextContent('New show');
});

it('excludes cancelled bookings from the upcoming count',async()=>{
 storeSession(asha);
 serveBookings([aBooking(),aBooking({status:'CANCELLED'})]);
 renderApp('/bookings');
 expect(await screen.findByRole('button',{name:'Upcoming 1'})).toBeVisible();
});

it('checks server status before a PDF download if another session cancelled',async()=>{
 storeSession(asha);
 const entry=aBooking();
 serveBookings([entry]);
 const {user}=renderApp('/bookings');
 const download=await screen.findByRole('button',{name:'Download PDF'});
 serveBookings([{...entry,status:'CANCELLED'}]);
 await user.click(download);
 await waitFor(()=>expect(screen.queryByRole('button',{name:'Download PDF'})).toBeNull());
 expect(within(screen.getByRole('article')).getByText('Cancelled')).toBeVisible();
});
