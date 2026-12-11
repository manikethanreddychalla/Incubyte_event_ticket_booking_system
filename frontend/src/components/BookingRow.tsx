import { useState } from 'react';
import type { MyBookingDto } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/format';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBadge } from './StatusBadge';

/** Mirrors the API: only a confirmed booking for an event that hasn't started can be cancelled. */
export const isCancellable = (booking: MyBookingDto, now = new Date()) =>
  booking.status === 'CONFIRMED' && new Date(booking.event.startsAt) > now;

export function BookingRow({ booking }: { booking: MyBookingDto }) {
  const started = new Date(booking.event.startsAt) <= new Date();
  const [confirming, setConfirming] = useState(false);
  const ticketWord = booking.tickets === 1 ? 'ticket' : 'tickets';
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
          <dd className="font-medium">{`${booking.tickets} ${ticketWord}`}</dd>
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
      {booking.status === 'CONFIRMED' && (
        <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          {isCancellable(booking) ? (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Cancel booking
            </button>
          ) : (
            started && <p className="text-sm text-slate-500">The event has started, so this booking can no longer be cancelled.</p>
          )}
        </div>
      )}
      {confirming && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel"
          cancelLabel="Keep booking"
          onConfirm={() => setConfirming(false)}
          onCancel={() => setConfirming(false)}
        >
          {`Cancel ${booking.tickets} ${ticketWord} for ${booking.event.name}? Your seats go back on sale.`}
        </ConfirmDialog>
      )}
    </article>
  );
}
