import type { MyBookingDto } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { StatusBadge } from './StatusBadge';

export function BookingRow({ booking }: { booking: MyBookingDto }) {
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{booking.event.name}</h2>
          <p className="text-sm text-slate-600">
            <time dateTime={booking.event.startsAt}>{formatDateTime(booking.event.startsAt)}</time>
            <span aria-hidden="true"> · </span>
            {booking.event.venue}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-slate-500">Tickets</dt>
          <dd className="font-medium">{`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Total</dt>
          <dd className="font-medium">{formatPrice(booking.totalPrice)}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-slate-500">Booked</dt>
          <dd className="font-medium">{`Booked ${formatDateTime(booking.bookedAt)}`}</dd>
        </div>
      </dl>
    </article>
  );
}
