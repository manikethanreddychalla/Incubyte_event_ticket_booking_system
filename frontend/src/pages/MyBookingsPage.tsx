import { EmptyState, LoadError, Loading } from '../components/Notice';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BookingRow } from '../components/BookingRow';
import { useMyBookings } from '../hooks/useMyBookings';

export function MyBookingsPage() {
  const [filter, setFilter] = useState('All bookings');
  const { state, reload, update } = useMyBookings();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());

    document.addEventListener('visibilitychange', tick);
    const next =
      state.status === 'ready'
        ? Math.min(...state.bookings.map((b) => Date.parse(b.event.startsAt)).filter((t) => t > now))
        : Infinity;
    const timer = Number.isFinite(next)
      ? setTimeout(tick, Math.min(next - Date.now() + 1, 2147483647))
      : undefined;
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [state, now]);
  const bookings = state.status === 'ready' ? state.bookings : [];
  const groups = [
    { label: 'All bookings', items: bookings },
    {
      label: 'Upcoming',
      items: bookings.filter((b) => b.status === 'CONFIRMED' && Date.parse(b.event.startsAt) > now),
    },
    {
      label: 'Past',
      items: bookings.filter((b) => b.status === 'CONFIRMED' && Date.parse(b.event.startsAt) <= now),
    },
    { label: 'Cancelled', items: bookings.filter((b) => b.status === 'CANCELLED') },
    { label: 'Confirmed', items: bookings.filter((b) => b.status === 'CONFIRMED') },
  ];
  const visible = groups.find((g) => g.label === filter)!.items;
  return (
    <section>
      <p className="ah-kicker mb-2">Your admission passes / 02</p>
      <h1 className="mb-6 text-2xl font-bold">My bookings</h1>
      {state.status === 'loading' && <Loading label="Loading your bookings…" />}
      {state.status === 'error' && <LoadError message={state.message} onRetry={() => void reload()} />}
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
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bookings">
            {groups.map(({ label, items }) => (
              <button
                key={label}
                aria-pressed={filter === label}
                onClick={() => setFilter(label)}
                className={`rounded-lg border border-slate-200 px-3 py-2 text-sm ${filter === label ? 'bg-indigo-600 text-black' : 'bg-white'}`}
              >
                {label} {items.length}
              </button>
            ))}
          </div>
          {!visible.length && <EmptyState>No bookings with this status.</EmptyState>}
          <div className="grid items-start gap-4 md:grid-cols-2">
            {[...visible]
              .sort((a, b) => Number(b.status === 'CONFIRMED') - Number(a.status === 'CONFIRMED'))
              .map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  onChange={(change) => update(booking.id, change)}
                />
              ))}
          </div>
        </div>
      )}
    </section>
  );
}
