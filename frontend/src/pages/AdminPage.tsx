import { AdminEventsTable } from '../components/AdminEventsTable';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';

export function AdminPage() {
  const { state, reload } = useUpcomingEvents();
  const noop = () => undefined;

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Manage events</h1>
      </div>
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
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">No upcoming events yet.</div>
      )}
      {state.status === 'ready' && state.events.length > 0 && (
        <AdminEventsTable events={state.events} onEdit={noop} onAddSeats={noop} onDelete={noop} />
      )}
    </section>
  );
}
