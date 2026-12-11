import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { anEvent, asha, storeSession } from '../test/fixtures';
import { API, server } from '../test/server';
import { renderApp } from '../test/renderApp';

/** Records every search query and answers with the given events. */
function recordSearches(events = [anEvent({ name: 'Rock Night' })]) {
  const queries: URLSearchParams[] = [];
  server.use(
    http.get(`${API}/api/events`, () => HttpResponse.json({ events: [anEvent({ name: 'Everything' })] })),
    http.get(`${API}/api/events/search`, ({ request }) => {
      queries.push(new URL(request.url).searchParams);
      return HttpResponse.json({ events });
    }),
  );
  return queries;
}

describe('dashboard search', () => {
  beforeEach(() => storeSession(asha));

  it('debounces the name box into a single search', async () => {
    const queries = recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.type(screen.getByLabelText(/^name$/i), 'rock');

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(queries).toHaveLength(1);
    expect(queries[0].get('name')).toBe('rock');
  });


  it('filters by venue', async () => {
    const queries = recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.type(screen.getByLabelText(/^venue$/i), 'HITEX');

    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(queries.at(-1)?.get('venue')).toBe('HITEX');
  });


  it('filters by category', async () => {
    const queries = recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.selectOptions(screen.getByLabelText(/^category$/i), 'CONFERENCE');

    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(queries.at(-1)?.get('category')).toBe('CONFERENCE');
  });


  it('filters by a date range covering whole local days, sent with the local offset', async () => {
    const queries = recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.type(screen.getByLabelText(/^from$/i), '2027-03-01');
    await user.type(screen.getByLabelText(/^to$/i), '2027-03-05');

    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(queries.at(-1)?.get('from')).toBe('2027-03-01T00:00:00.000+05:30');
    expect(queries.at(-1)?.get('to')).toBe('2027-03-05T23:59:59.999+05:30');
  });


  it('filters by a price range in rupees', async () => {
    const queries = recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '1500.50');

    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(queries.at(-1)?.get('minPrice')).toBe('500');
    expect(queries.at(-1)?.get('maxPrice')).toBe('1500.50');
  });


  it('lists active filters and clears them all at once', async () => {
    recordSearches();
    const { user } = renderApp('/');
    await screen.findByRole('heading', { name: 'Everything' });

    await user.type(screen.getByLabelText(/^name$/i), 'rock');
    await user.selectOptions(screen.getByLabelText(/^category$/i), 'CONCERT');
    await screen.findByRole('heading', { name: 'Rock Night' });

    const active = screen.getByRole('list', { name: /active filters/i });
    expect(active).toHaveTextContent('Name: rock');
    expect(active).toHaveTextContent('Category: Concert');

    await user.click(screen.getByRole('button', { name: /clear all/i }));

    expect(await screen.findByRole('heading', { name: 'Everything' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^name$/i)).toHaveValue('');
    expect(screen.queryByRole('list', { name: /active filters/i })).not.toBeInTheDocument();
  });
});
