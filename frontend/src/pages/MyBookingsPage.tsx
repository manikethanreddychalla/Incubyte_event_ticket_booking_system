import { BookingRow } from '../components/BookingRow';
import { useMyBookings } from '../hooks/useMyBookings';

export function MyBookingsPage() {
  const { state, reload } = useMyBookings();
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
      {state.status === 'ready' && (
        <div className="space-y-4">
          {state.bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </section>
  );
}
