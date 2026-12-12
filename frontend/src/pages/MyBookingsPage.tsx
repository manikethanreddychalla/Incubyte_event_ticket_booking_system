import { EmptyState, LoadError, Loading } from '../components/Notice';
import { useState } from 'react';
import { Link } from 'react-router';
import { BookingRow } from '../components/BookingRow';
import { useMyBookings } from '../hooks/useMyBookings';

export function MyBookingsPage() {
  const [filter, setFilter] = useState('ALL');
  const { state, reload, update } = useMyBookings();
  return (
    <section>
      <p className="ah-kicker mb-2">Your admission passes / 02</p>
      <h1 className="mb-6 text-2xl font-bold">My bookings</h1>
      {state.status === 'loading' && <Loading label="Loading your bookings…" />}
      {state.status === 'error' && (
        <LoadError message={state.message} onRetry={() => void reload()} />
      )}
      {state.status === 'ready' && state.bookings.length === 0 && (
        <EmptyState>
          <p>You haven't booked anything yet.</p>
          <Link to="/" className="mt-3 inline-block font-semibold text-indigo-600 hover:underline">
            Browse events
          </Link>
        </EmptyState>
      )}
      {state.status === 'ready' && state.bookings.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">{['ALL','CONFIRMED','CANCELLED'].map(status => <button type="button" key={status} aria-label={`${status === "ALL" ? "All bookings" : status === "CONFIRMED" ? "Confirmed" : "Cancelled"} ${state.bookings.filter(b => status === "ALL" || b.status === status).length}`} aria-pressed={filter === status} onClick={() => setFilter(status)} className={`rounded-lg border border-slate-200 p-3 text-left ${filter === status ? 'bg-indigo-50' : 'bg-white'}`}><span className="block text-xs text-slate-600">{status === 'ALL' ? 'All bookings' : status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}</span><strong className="text-2xl">{state.bookings.filter(b => status === 'ALL' || b.status === status).length}</strong></button>)}</div>
          {!state.bookings.some(b => filter === 'ALL' || b.status === filter) && <EmptyState>No bookings with this status.</EmptyState>}
          <div className="grid items-start gap-4 md:grid-cols-2">{state.bookings.filter(b => filter === 'ALL' || b.status === filter).sort((a,b) => Number(b.status === 'CONFIRMED') - Number(a.status === 'CONFIRMED')).map((booking) => (
            <BookingRow key={booking.id} booking={booking} onChange={(change) => update(booking.id, change)} />
          ))}</div>
        </div>
      )}
    </section>
  );
}
