import { EmptyState, LoadError, Loading } from '../components/Notice';
import { useState } from 'react';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { fieldErrorsFrom } from '../lib/fieldErrors';
import { emptyFilters, FILTER_FIELDS, toSearchParams, type Filters } from '../lib/search';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';

export function DashboardPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const query = useDebouncedValue(toSearchParams(filters).toString(), 300);
  const { state, reload, refresh, updateEvent } = useUpcomingEvents(query);
  const invalidFilters = state.status === 'error' && state.code === 'VALIDATION_ERROR';
  const filterErrors = invalidFilters ? fieldErrorsFrom(state.message, FILTER_FIELDS) : { byField: {}, other: [] };
  return (
    <section>
      <div className="ah-hero"><p className="ah-kicker">The live experience / 01</p><h1 className="font-bold">Upcoming events</h1><p className="max-w-sm text-slate-600">Discover the moments worth showing up for.</p></div>
      <SearchFilters filters={filters} errors={filterErrors.byField} onChange={setFilters} />
      {state.status === 'loading' && <Loading label="Loading events…" />}
      {invalidFilters && (
        <p className="text-sm text-slate-600">
          {filterErrors.other.length > 0 ? filterErrors.other.join('. ') : 'Fix the highlighted filters to see events.'}
        </p>
      )}
      {state.status === 'error' && !invalidFilters && (
        <LoadError message={state.message} onRetry={() => void reload()} />
      )}
      {state.status === 'ready' && state.events.length === 0 && (
        <EmptyState>
          {query ? 'No events match these filters. Try widening them.' : 'No upcoming events right now. Check back soon.'}
        </EmptyState>
      )}
      {state.status === 'ready' && state.events.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
