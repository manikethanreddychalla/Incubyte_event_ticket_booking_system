import { EmptyState, LoadError, Loading } from '../components/Notice';
import { categoryOptions } from '../lib/categories';
import { useState } from 'react';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { fieldErrorsFrom } from '../lib/fieldErrors';
import { emptyFilters, FILTER_FIELDS, toSearchParams, type Filters } from '../lib/search';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';

export function DashboardPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState('date');
  const query = useDebouncedValue(toSearchParams(filters).toString(), 300);
  const { state, reload, refresh, updateEvent } = useUpcomingEvents(query);
  const invalidFilters = state.status === 'error' && state.code === 'VALIDATION_ERROR';
  const filterErrors = invalidFilters ? fieldErrorsFrom(state.message, FILTER_FIELDS) : { byField: {}, other: [] };
  return (
    <section>
      <div className="ah-hero ah-hero-compact"><p className="ah-kicker">The live experience / 01</p><h1 className="font-bold">Upcoming events</h1><p className="max-w-sm text-slate-600">Discover the moments worth showing up for.</p><a href="#event-discovery" className="mt-4 inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold">Explore events ↓</a></div>
      <div id="event-discovery" className="mb-4 flex scroll-mt-28 flex-wrap gap-2" aria-label="Quick categories">
        {[{value:'',label:'All events'}, ...categoryOptions].map(c => <button key={c.value} type="button" aria-pressed={filters.category === c.value} onClick={() => setFilters(f => ({...f, category:c.value}))} className={`rounded-lg border border-slate-200 px-4 py-3 text-sm ${filters.category === c.value ? 'bg-indigo-600 text-[#141613] font-semibold' : 'bg-white hover:bg-slate-50'}`}>{c.label}</button>)}
      </div>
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
        <><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p>{state.events.length} {state.events.length === 1 ? 'event' : 'events'} found</p><label className="text-sm">Sort by <select className="ml-2 rounded border border-slate-200 p-2" value={sort} onChange={e => setSort(e.target.value)}><option value="date">Date</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...state.events].sort((a,b) => sort === 'low' ? a.price-b.price : sort === 'high' ? b.price-a.price : Date.parse(a.startsAt)-Date.parse(b.startsAt)).map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onSeatsChange={(seatsAvailable) => updateEvent(event.id, { seatsAvailable })}
              onStale={() => void refresh()}
            />
          ))}
        </div></>
      )}
    </section>
  );
}
