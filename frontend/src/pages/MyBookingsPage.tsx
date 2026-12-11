import { Link } from 'react-router';
import { BookingRow } from '../components/BookingRow';
import { useMyBookings } from '../hooks/useMyBookings';

export function MyBookingsPage() {
  const { state, reload, update } = useMyBookings();
  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold">My bookings</h1>
      {state.status === 'loading' && (
        <p role="status" className="text-slate-500">
          Loading your bookings…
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
      {state.status === 'ready' && state.bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          <p>You haven't booked anything yet.</p>
          <Link to="/" className="mt-3 inline-block font-semibold text-indigo-600 hover:underline">
            Browse events
          </Link>
        </div>
      )}
      {state.status === 'ready' && state.bookings.length > 0 && (
        <div className="space-y-4">
          {state.bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} onChange={(change) => update(booking.id, change)} />
          ))}
        </div>
      )}
    </section>
  );
}
