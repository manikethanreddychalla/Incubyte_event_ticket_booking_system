import { useState } from 'react';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { AdminEventsTable } from '../components/AdminEventsTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { useAdminEvents } from '../hooks/useAdminEvents';
import { useUpcomingEvents } from '../hooks/useUpcomingEvents';
import type { EventDto } from '../api/types';
import { eventToForm, toEventPayload, type EventFormValues } from '../lib/eventForm';

export function AdminPage() {
  const { state, reload, upsertEvent, removeEvent } = useUpcomingEvents();
  const admin = useAdminEvents();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EventDto>();
  const [deleting, setDeleting] = useState<EventDto>();
  const [addingSeats, setAddingSeats] = useState<EventDto>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string }>();

  async function addSeats(event: EventDto, seats: number) {
    upsertEvent(await admin.addSeats(event.id, seats));
    setAddingSeats(undefined);
    setNotice({ kind: 'success', message: `Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${event.name}.` });
  }

  async function confirmDelete(event: EventDto) {
    setBusy(true);
    try {
      await admin.remove(event.id);
      removeEvent(event.id);
      setNotice({ kind: 'success', message: `${event.name} was deleted.` });
    } catch (err) {
      const { code, message } = err as { code?: string; message?: string };
      setNotice({
        kind: 'error',
        message:
          code === 'EVENT_HAS_BOOKINGS'
            ? `${event.name} can't be deleted because people hold confirmed bookings for it. They must cancel first.`
            : (message ?? 'Could not delete the event.'),
      });
    } finally {
      setBusy(false);
      setDeleting(undefined);
    }
  }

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
      {notice && (
        <p
          role={notice.kind === 'success' ? 'status' : 'alert'}
          className={`mb-4 rounded-lg px-3 py-2 text-sm ${notice.kind === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700 ring-1 ring-red-200'}`}
        >
          {notice.message}
        </p>
      )}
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
        <AdminEventsTable events={state.events} onEdit={setEditing} onAddSeats={setAddingSeats} onDelete={setDeleting} />
      )}
      {addingSeats && <AddSeatsDialog event={addingSeats} onClose={() => setAddingSeats(undefined)} onSubmit={(seats) => addSeats(addingSeats, seats)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete this event?"
          confirmLabel="Yes, delete"
          cancelLabel="Keep event"
          busy={busy}
          onConfirm={() => void confirmDelete(deleting)}
          onCancel={() => setDeleting(undefined)}
        >
          {`Delete ${deleting.name}? This cannot be undone.`}
        </ConfirmDialog>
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
