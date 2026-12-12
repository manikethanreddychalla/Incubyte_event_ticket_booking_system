import { EmptyState, LoadError, Loading } from '../components/Notice';
import { Link } from 'react-router';
import { BookingRow } from '../components/BookingRow';
import { useMyBookings } from '../hooks/useMyBookings';

export function MyBookingsPage() {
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
          {state.bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} onChange={(change) => update(booking.id, change)} />
          ))}
        </div>
      )}
    </section>
  );
}
