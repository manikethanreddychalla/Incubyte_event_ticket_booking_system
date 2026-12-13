import { useAuth } from '../auth/AuthContext';
import { downloadTicket } from '../lib/downloadTicket';
import { useEventStarted } from '../hooks/useEventStarted';
import { Notice } from './Notice';
import { useState } from 'react';
import type { MyBookingDto } from '../api/types';
import { useCancelBooking } from '../hooks/useCancelBooking';
import { formatDateTime, formatPrice } from '../lib/format';
import { ConfirmDialog } from './ConfirmDialog';
import { StatusBadge } from './StatusBadge';

/** Mirrors the API: only a confirmed booking for an event that hasn't started can be cancelled. */
export const isCancellable = (booking: MyBookingDto, now = new Date()) =>
  booking.status === 'CONFIRMED' && new Date(booking.event.startsAt) > now;

type Props = {
  booking: MyBookingDto;
  /** Called with the fields the API changed after a cancellation. */
  onChange?: (change: Partial<MyBookingDto>) => void;
};

const STARTED_MESSAGE = 'The event has started, so this booking can no longer be cancelled.';

type Notice = { kind: 'success' | 'error'; message: string };

export function BookingRow({ booking, onChange }: Props) {
  const [startedOverride, setStartedOverride] = useState(false);
  const started = useEventStarted(booking.event.startsAt) || startedOverride;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const cancelBooking = useCancelBooking();

  const { api } = useAuth();
  async function download() {
    if (busy || !isCancellable(booking)) return;
    setBusy(true);
    try {
      const { bookings } = await api.get<{ bookings: MyBookingDto[] }>('/api/bookings/me');
      const latest = bookings.find((item) => item.id === booking.id);
      if (!latest) throw new Error();
      onChange?.(latest);
      if (isCancellable(latest)) await downloadTicket(latest);
    } catch {
      setNotice({
        kind: 'error',
        message: 'Could not download the pass. Refresh your bookings and try again.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (busy || !isCancellable(booking)) return;
    setBusy(true);
    try {
      const updated = await cancelBooking(booking.id);
      onChange?.({ status: updated.status, cancelledAt: updated.cancelledAt });
      setNotice({ kind: 'success', message: 'Booking cancelled. Your seats are back on sale.' });
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'ALREADY_CANCELLED') {
        onChange?.({ status: 'CANCELLED' });
        setNotice({ kind: 'error', message: 'This booking was already cancelled, so nothing changed.' });
      } else if (code === 'EVENT_STARTED') {
        setStartedOverride(true);
        setNotice({ kind: 'error', message: STARTED_MESSAGE });
      } else {
        setNotice({
          kind: 'error',
          message: (err as Error).message ?? 'Could not cancel. Please try again.',
        });
      }
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }
  const ticketWord = booking.tickets === 1 ? 'ticket' : 'tickets';
  return (
    <article
      className={`ah-ticket ah-wallet overflow-hidden rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200 ${booking.status === 'CANCELLED' ? 'ah-wallet-cancelled' : ''}`}
    >
      <div className="ah-wallet-art" aria-hidden="true">
        <span>EVENTORA.</span>
        <strong>
          {new Date(booking.event.startsAt)
            .toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
            .toUpperCase()}
        </strong>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="ah-kicker mb-2">EVENTORA / Admission pass</p>
          <h2 className="text-lg font-semibold">{booking.event.name}</h2>
          <p className="text-sm text-slate-600">
            <time dateTime={booking.event.startsAt}>{formatDateTime(booking.event.startsAt)}</time>
            <span aria-hidden="true"> · </span>
            {booking.event.venue}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm xl:grid-cols-3">
        <div>
          <dt className="text-slate-500">Tickets</dt>
          <dd className="font-medium">{`${booking.tickets} ${ticketWord}`}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Total</dt>
          <dd className="font-medium">{formatPrice(booking.totalPrice)}</dd>
        </div>
        <div className="col-span-2 xl:col-span-1">
          <dt className="text-slate-500">Booked</dt>
          <dd className="font-medium">{formatDateTime(booking.bookedAt)}</dd>
        </div>
      </dl>
      <p className="mt-3 break-all text-xs text-slate-600">Booking reference: {booking.id}</p>
      {booking.status === 'CONFIRMED' && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
          {isCancellable(booking) && !started ? (
            <>
              <button
                disabled={busy}
                onClick={download}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold"
              >
                Download PDF
              </button>
              <button
                disabled={busy}
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Cancel booking
              </button>
            </>
          ) : (
            started && !notice && <p className="text-sm text-slate-500">{STARTED_MESSAGE}</p>
          )}
        </div>
      )}
      {notice && <Notice kind={notice.kind} message={notice.message} className="mt-3" />}
      {confirming && !started && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel"
          cancelLabel="Keep booking"
          busy={busy}
          onConfirm={() => void cancel()}
          onCancel={() => setConfirming(false)}
        >
          {`Cancel ${booking.tickets} ${ticketWord} for ${booking.event.name}? Your seats go back on sale.`}
        </ConfirmDialog>
      )}
    </article>
  );
}
