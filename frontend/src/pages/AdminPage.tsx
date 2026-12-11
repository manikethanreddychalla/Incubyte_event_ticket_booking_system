import { useState } from 'react';
import { AdminEventsTable } from '../components/AdminEventsTable';
import { EventFormDialog } from '../components/EventFormDialog';
import { useAdminEvents } from '../hooks/useAdminEvents';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';
import type { EventDto } from '../api/types';
import { eventToForm, toEventPayload, type EventFormValues } from '../lib/eventForm';

export function AdminPage() {
  const { state, reload, upsertEvent } = useUpcomingEvents();
  const admin = useAdminEvents();
  const noop = () => undefined;
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EventDto>();

  async function save(id: string, values: EventFormValues) {
    upsertEvent(await admin.update(id, toEventPayload(values, { withSeats: false })));
    setEditing(undefined);
  }

  async function create(values: EventFormValues) {
    upsertEvent(await admin.create(toEventPayload(values, { withSeats: true })));
    setCreating(false);
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Manage events</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          New event
        </button>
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
        <AdminEventsTable events={state.events} onEdit={setEditing} onAddSeats={noop} onDelete={noop} />
      )}
      {editing && (
        <EventFormDialog
          mode="edit"
          initial={eventToForm(editing)}
          onClose={() => setEditing(undefined)}
          onSubmit={(values) => save(editing.id, values)}
        />
      )}
      {creating && <EventFormDialog mode="create" onClose={() => setCreating(false)} onSubmit={create} />}
    </section>
  );
}
