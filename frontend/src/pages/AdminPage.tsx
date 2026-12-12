import { EmptyState, LoadError, Loading, Notice } from '../components/Notice';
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
  const [inventoryQuery, setInventoryQuery] = useState('');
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
      <p className="ah-kicker mb-2">Backstage / Box office</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Manage events</h1><p className="mt-2 text-sm text-slate-600">Manage your live events and ticket inventory.</p></div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          New event
        </button>
      </div>
      {state.status === 'ready' && <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Upcoming events count', title: 'Upcoming events', value: state.events.length, icon: '▦' },
          { label: 'Available seats', title: 'Available seats', value: state.events.reduce((sum, event) => sum + event.seatsAvailable, 0), icon: '▱' },
          { label: 'Sold-out events', title: 'Sold-out events', value: state.events.filter(event => event.seatsAvailable === 0).length, icon: '◉' },
          { label: 'Active categories', title: 'Active categories', value: new Set(state.events.map(event => event.category)).size, icon: '◇' },
        ].map(metric => <div key={metric.label} className="ah-metric rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex justify-between gap-2 text-sm text-slate-600">{metric.title}<span aria-hidden="true" className="text-indigo-700">{metric.icon}</span></div>
          <p aria-label={metric.label} className="mt-3 text-3xl font-bold tabular-nums">{metric.value}</p>
        </div>)}
      </div>}
      {notice && <Notice kind={notice.kind} message={notice.message} className="mb-4" />}
      {state.status === 'loading' && <Loading label="Loading events…" />}
      {state.status === 'error' && (
        <LoadError message={state.message} onRetry={() => void reload()} />
      )}
      {state.status === 'ready' && state.events.length === 0 && (
        <EmptyState>No upcoming events yet.</EmptyState>
      )}
      {state.status === 'ready' && state.events.length > 0 && (
        <div><div className="mb-6 rounded-xl border border-slate-200 bg-white p-4"><h2 className="mb-3 font-semibold">Events by category</h2>{Array.from(new Set(state.events.map(e => e.category))).map(category => { const count = state.events.filter(e => e.category === category).length; return <div key={category} className="mb-2 flex items-center gap-3"><span className="w-28 text-xs">{category}</span><div className="h-2 flex-1 rounded bg-slate-100"><div className="h-2 rounded bg-indigo-600" style={{width: `${count/state.events.length*100}%`}}/></div><span>{count}</span></div>; })}</div><h2 className="mb-3 text-lg font-semibold">Event inventory</h2><label className="mb-4 block text-sm">Find an event<input className="mt-1 block w-full rounded-lg border border-slate-200 p-3" placeholder="Name or event code" value={inventoryQuery} onChange={e => setInventoryQuery(e.target.value)}/></label><AdminEventsTable events={state.events.filter(e => (e.name+' '+e.code).toLowerCase().includes(inventoryQuery.trim().toLowerCase()))} onEdit={setEditing} onAddSeats={setAddingSeats} onDelete={setDeleting} /></div>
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
