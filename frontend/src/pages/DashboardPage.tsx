import { useState } from 'react';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { emptyFilters, toSearchParams, type Filters } from '../lib/search';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';

export function DashboardPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const query = useDebouncedValue(toSearchParams(filters).toString(), 300);
  const { state, reload, refresh, updateEvent } = useUpcomingEvents(query);
  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold">Upcoming events</h1>
      <SearchFilters filters={filters} onChange={setFilters} />
      {state.status === 'loading' && (
        <p role="status" className="text-slate-500">
          Loading events…
        </p>
      )}
      {state.status === 'error' && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
          <p>{state.message}</p>
          <button type="button" onClick={() => void reload()} className="mt-2 font-semibold underline">
            Try again
          </button>
        </div>
      )}
      {state.status === 'ready' && state.events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No upcoming events right now. Check back soon.
        </div>
      )}
      {state.status === 'ready' && state.events.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onSeatsChange={(seatsAvailable) => updateEvent(event.id, { seatsAvailable })}
              onStale={() => void refresh()}
            />
          ))}
        </div>
      )}
    </section>
  );
}
