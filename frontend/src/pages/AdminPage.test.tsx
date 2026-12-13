import { screen, waitFor, within } from '@testing-library/react';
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

    expect(await screen.findByLabelText('Available seats')).toHaveTextContent('12');
    expect(screen.getByLabelText('Upcoming events count')).toHaveTextContent('1');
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
      await user.type(form.getByLabelText(/starts at/i), '2000-01-01');
      await user.selectOptions(form.getByLabelText('Hour'), '10');
      await user.selectOptions(form.getByLabelText('Minute'), '00');
      await user.selectOptions(form.getByLabelText('AM/PM'), 'AM');
      await user.click(form.getByRole('button', { name: /create event/i }));

      expect(form.getByText('Price must be 0 or more, with at most 2 decimal places')).toBeInTheDocument();
      expect(form.getByText('Seats must be a whole number, 0 or more')).toBeInTheDocument();
      expect(form.getByText('Start must be in the future')).toBeInTheDocument();
    });

    it.each([['AM', '00'], ['PM', '12']])('converts 12 %s correctly and clears corrected errors', async (period, expectedHour) => {
      let body: any;
      server.use(http.post(`${API}/api/events`, async ({request}) => {
        body = await request.json();
        return HttpResponse.json({event: anEvent({name: 'Boundary Show'})}, {status: 201});
      }));
      const {user, form} = await openCreateForm();
      await user.click(form.getByRole('button', {name: /create event/i}));
      await user.type(form.getByLabelText(/code/i), 'BOUNDARY');
      await user.type(form.getByLabelText(/name/i), 'Boundary Show');
      await user.type(form.getByLabelText(/venue/i), 'HITEX');
      await user.selectOptions(form.getByLabelText(/category/i), 'CONCERT');
      await user.type(form.getByLabelText(/starts at/i), '2099-02-10');
      await user.selectOptions(form.getByLabelText('Hour'), '12');
      await user.selectOptions(form.getByLabelText('Minute'), '00');
      await user.selectOptions(form.getByLabelText('AM/PM'), period);
      await user.type(form.getByLabelText(/price/i), '100');
      await user.type(form.getByLabelText(/seats/i), '10');
      expect(form.queryByText('Price is required')).not.toBeInTheDocument();
      expect(form.queryByText('Seats is required')).not.toBeInTheDocument();
      await user.click(form.getByRole('button', {name: /create event/i}));
      await waitFor(() => expect(body?.startsAt).toBe(`2099-02-10T${expectedHour}:00:00.000+05:30`));
    });

    it('creates the event with the code upper-cased and the local start time sent with its offset', async () => {
      let body: unknown;
      server.use(
        http.post(`${API}/api/events`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ event: anEvent({ id: 'e-new', code: 'ROCK-9', name: 'Rock Night', seatsAvailable: 100 }) }, { status: 201 });
        }),
      );
      const { user, form } = await openCreateForm();

      await user.type(form.getByLabelText(/code/i), ' rock-9 ');
      await user.type(form.getByLabelText(/name/i), 'Rock Night');
      await user.type(form.getByLabelText(/venue/i), 'HITEX');
      await user.selectOptions(form.getByLabelText(/category/i), 'CONCERT');
      await user.type(form.getByLabelText(/starts at/i), '2099-02-10');
      await user.selectOptions(form.getByLabelText('Hour'), '07');
      await user.selectOptions(form.getByLabelText('Minute'), '00');
      await user.selectOptions(form.getByLabelText('AM/PM'), 'PM');
      await user.type(form.getByLabelText(/price/i), '1500.5');
      await user.type(form.getByLabelText(/seats/i), '100');
      await user.click(form.getByRole('button', { name: /create event/i }));

      expect(await screen.findByRole('rowheader', { name: 'Rock Night' })).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(body).toEqual({
        code: 'ROCK-9',
        name: 'Rock Night',
        venue: 'HITEX',
        category: 'CONCERT',
        startsAt: '2099-02-10T19:00:00.000+05:30',
        price: 1500.5,
        seatsAvailable: 100,
      });
    });

    it.each([
      ['EVENT_CODE_TAKEN', 409, 'An event with that code already exists', /code/i, 'An event with that code already exists'],
      ['VALIDATION_ERROR', 400, 'startsAt: Event must start in the future', /starts at/i, 'Event must start in the future'],
    ])('shows a %s refusal under the matching field and keeps the form open', async (code, status, message, label, shown) => {
      server.use(http.post(`${API}/api/events`, () => HttpResponse.json({ error: { code, message } }, { status })));
      const { user, form } = await openCreateForm();

      await user.type(form.getByLabelText(/code/i), 'rock-1');
      await user.type(form.getByLabelText(/name/i), 'Rock Night');
      await user.type(form.getByLabelText(/venue/i), 'HITEX');
      await user.selectOptions(form.getByLabelText(/category/i), 'CONCERT');
      await user.type(form.getByLabelText(/starts at/i), '2099-02-10');
      await user.selectOptions(form.getByLabelText('Hour'), '07');
      await user.selectOptions(form.getByLabelText('Minute'), '00');
      await user.selectOptions(form.getByLabelText('AM/PM'), 'PM');
      await user.type(form.getByLabelText(/price/i), '100');
      await user.type(form.getByLabelText(/seats/i), '10');
      await user.click(form.getByRole('button', { name: /create event/i }));

      await waitFor(() => expect(form.getByLabelText(label)).toHaveAccessibleDescription(shown));
      expect(screen.getByRole('dialog', { name: /new event/i })).toBeInTheDocument();
    });
  });


  it('edits an event from a prefilled form and updates its row', async () => {
    const event = anEvent({ id: 'e-rock', code: 'ROCK-1', name: 'Rock Night', venue: 'HITEX', category: 'CONCERT', startsAt: '2099-02-10T13:30:00.000Z', price: 1500 });
    serveEvents([event]);
    let body: unknown;
    server.use(
      http.put(`${API}/api/events/e-rock`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ event: { ...event, name: 'Rock Night II', price: 1750 } });
      }),
    );
    const { user } = renderApp('/admin');

    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /edit/i }));
    const form = within(screen.getByRole('dialog', { name: /edit event/i }));
    expect(form.getByLabelText(/code/i)).toHaveValue('ROCK-1');
    expect(form.getByLabelText(/starts at/i)).toHaveValue('2099-02-10');
    expect(form.getByLabelText('Hour')).toHaveValue('07');
    expect(form.getByLabelText('Minute')).toHaveValue('00');
    expect(form.getByLabelText('AM/PM')).toHaveValue('PM');
    expect(form.queryByLabelText(/seats/i)).not.toBeInTheDocument();

    await user.clear(form.getByLabelText(/name/i));
    await user.type(form.getByLabelText(/name/i), 'Rock Night II');
    await user.clear(form.getByLabelText(/price/i));
    await user.type(form.getByLabelText(/price/i), '1750');
    await user.click(form.getByRole('button', { name: /save changes/i }));

    const row = await rowFor('Rock Night II');
    expect(row.getByText('₹1,750.00')).toBeInTheDocument();
    expect(body).toEqual({
      code: 'ROCK-1',
      name: 'Rock Night II',
      venue: 'HITEX',
      category: 'CONCERT',
      startsAt: '2099-02-10T19:00:00.000+05:30',
      price: 1750,
    });
  });


  it('deletes an event after confirmation', async () => {
    serveEvents([anEvent({ id: 'e-rock', name: 'Rock Night' })]);
    let deleted = false;
    server.use(
      http.delete(`${API}/api/events/e-rock`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderApp('/admin');

    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /delete/i }));
    const dialog = within(screen.getByRole('alertdialog', { name: /delete this event/i }));
    expect(dialog.getByText(/delete rock night\? this cannot be undone\./i)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: /yes, delete/i }));

    await waitFor(() => expect(screen.queryByRole('rowheader', { name: 'Rock Night' })).not.toBeInTheDocument());
    expect(deleted).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent('Rock Night was deleted.');
  });


  it('explains EVENT_HAS_BOOKINGS and keeps the event', async () => {
    serveEvents([anEvent({ id: 'e-rock', name: 'Rock Night' })]);
    server.use(
      http.delete(`${API}/api/events/e-rock`, () =>
        HttpResponse.json({ error: { code: 'EVENT_HAS_BOOKINGS', message: 'Event has confirmed bookings' } }, { status: 409 }),
      ),
    );
    const { user } = renderApp('/admin');

    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /delete/i }));
    await user.click(screen.getByRole('button', { name: /yes, delete/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Rock Night can't be deleted because people hold confirmed bookings for it. They must cancel first.",
    );
    expect(screen.getByRole('rowheader', { name: 'Rock Night' })).toBeInTheDocument();
  });


  it('add seats only accepts a whole number of at least 1', async () => {
    serveEvents([anEvent({ id: 'e-rock', name: 'Rock Night' })]);
    const { user } = renderApp('/admin');

    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /add seats/i }));
    const form = within(screen.getByRole('dialog', { name: /add seats to rock night/i }));
    for (const bad of ['0', '2.5', 'ten']) {
      await user.clear(form.getByLabelText(/seats to add/i));
      await user.type(form.getByLabelText(/seats to add/i), bad);
      await user.click(form.getByRole('button', { name: /^add seats$/i }));
      expect(form.getByLabelText(/seats to add/i)).toHaveAccessibleDescription('Enter a whole number of at least 1');
    }
  });


  it('adds seats and updates the row', async () => {
    const event = anEvent({ id: 'e-rock', name: 'Rock Night', seatsAvailable: 12 });
    serveEvents([event]);
    server.use(
      http.post(`${API}/api/events/e-rock/add-seats`, async ({ request }) => {
        expect(await request.json()).toEqual({ seats: 8 });
        return HttpResponse.json({ event: { ...event, seatsAvailable: 20 } });
      }),
    );
    const { user } = renderApp('/admin');

    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /add seats/i }));
    const form = within(screen.getByRole('dialog', { name: /add seats to rock night/i }));
    await user.type(form.getByLabelText(/seats to add/i), '8');
    await user.click(form.getByRole('button', { name: /^add seats$/i }));

    expect(await (await rowFor('Rock Night')).findByText('20')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Added 8 seats to Rock Night.');
    expect(screen.getByLabelText('Available seats')).toHaveTextContent('20');
  });
  it('shows a load error and retries Admin events', async () => {
    let attempts = 0;
    server.use(http.get(`${API}/api/events`, () => {
      attempts++;
      return attempts === 1
        ? HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Unable to load events' } }, { status: 500 })
        : HttpResponse.json({ events: [anEvent({ name: 'Recovered Show' })] });
    }));
    const { user } = renderApp('/admin');
    expect(await screen.findByText('Unable to load events')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('rowheader', { name: 'Recovered Show' })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('keeps the add-seats dialog open on API refusal, without changing seats', async () => {
    serveEvents([anEvent({ id: 'e-rock', name: 'Rock Night', seatsAvailable: 12 })]);
    server.use(http.post(`${API}/api/events/e-rock/add-seats`, () =>
      HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Seat limit reached' } }, { status: 400 }),
    ));
    const { user } = renderApp('/admin');
    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /add seats/i }));
    const dialog = within(screen.getByRole('dialog', { name: /add seats to rock night/i }));
    await user.type(dialog.getByLabelText(/seats to add/i), '8');
    await user.click(dialog.getByRole('button', { name: /^add seats$/i }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Seat limit reached');
    expect(dialog.getByText(/12 seats are available now/i)).toBeInTheDocument();
    expect((await rowFor('Rock Night')).getByText('12')).toBeInTheDocument();
  });

  it('closes the add-seats and edit dialogs on Escape', async () => {
    serveEvents([anEvent({ name: 'Rock Night' })]);
    const { user } = renderApp('/admin');
    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /add seats/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click((await rowFor('Rock Night')).getByRole('button', { name: /^edit/i }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

});
it('prefills and updates the optional poster and description',async()=>{
 storeSession(admin);
 const event={...anEvent(),description:'A show',posterUrl:'https://example.org/1.jpg'};
 serveEvents([event]);
 let sent: unknown;
 server.use(http.put(API+'/api/events/'+event.id,async({request})=>{
   sent=await request.json();return HttpResponse.json({event});
 }));
 const {user}=renderApp('/admin');
 await user.click((await rowFor(event.name)).getByRole('button',{name:/edit/i}));
 const poster=screen.getByLabelText(/poster url/i);
 expect(poster).toHaveValue(event.posterUrl);
 await user.clear(poster);
 await user.type(screen.getByLabelText(/description/i),' tonight');
 await user.click(screen.getByRole('button',{name:/save changes/i}));
 await waitFor(()=>expect(sent).toMatchObject({posterUrl:null,description:'A show tonight'}));
});
