import { EventCard } from '../components/EventCard';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';

export function DashboardPage() {
  const { state } = useUpcomingEvents();
  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold">Upcoming events</h1>
      {state.status === 'loading' && (
        <p role="status" className="text-slate-500">
          Loading events…
        </p>
      )}
      {state.status === 'ready' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}
