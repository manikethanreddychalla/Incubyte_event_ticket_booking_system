import {Details, Poster} from "./Discovery";
import { useEventStarted } from '../hooks/useEventStarted';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { Dialog } from './Dialog';
import { Notice } from './Notice';
import { useId, useState } from 'react';
import { useBookTickets } from '../hooks/useBookTickets';
import type { EventDto, BookingDto } from '../api/types';
import { availability, explainRefusal, type Availability } from '../lib/booking';
import { formatCategory, formatDateTime, formatPrice, seatsLabel } from '../lib/format';

const closedLabel = { soldOut: 'Sold out', started: 'Booking closed' } as const;

type Outcome = { kind: 'success' | 'error'; message: string };

type Props = {
  event: EventDto;
  /** Called with the new seat count after a booking changes it. */
  onSeatsChange?: (seatsAvailable: number) => void;
  /** Asks for fresh event data when the card's seat count turned out to be stale. */
  onStale?: () => void;
};

export function EventCard({ event, onSeatsChange, onStale }: Props) {
  const soldOut = event.seatsAvailable === 0;
  const [startedOverride, setStartedOverride] = useState(false);
  const started = useEventStarted(event.startsAt);
  const state: Availability = started || startedOverride ? 'started' : availability(event);
  const max = event.seatsAvailable;
  const pickerId = useId();
  const [quantity, setQuantity] = useState('1');
  // Bound the size of the dropdown, not the number of tickets.
  const useDropdown = max <= 100;
  const tickets = useDropdown ? Math.min(Number(quantity) || 1, max) : Number(quantity);
  const valid = Number.isSafeInteger(tickets) && tickets >= 1 && tickets <= max;
  const [review, setReview] = useState<number>();
  const [pass, setPass] = useState<BookingDto>();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const bookTickets = useBookTickets();

  async function book() {
    if (busy || review === undefined || availability(event) !== 'open') return;
    setBusy(true);
    setOutcome(undefined);
    try {
      const booking = await bookTickets(event.id, review);
      setPass(booking);
      onSeatsChange?.(event.seatsAvailable - booking.tickets);
      setQuantity('1');
    } catch (err) {
      const refusal = explainRefusal(err);
      setOutcome({ kind: 'error', message: refusal.message });
      if (refusal.effect === 'soldOut') onSeatsChange?.(0);
      if (refusal.effect === 'started') setStartedOverride(true);
      if (refusal.effect === 'refresh') onStale?.();
    } finally {
      setBusy(false);
      setReview(undefined);
    }
  }
  return (
    <article id={"event-"+event.id} className="ah-interactive discovery-card flex flex-col overflow-hidden rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="card-cover"><Poster event={event}/><span>{event.code}</span></div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {formatCategory(event.category)}
        </span>
        <span className={`text-xs font-medium ${soldOut ? 'text-red-600' : event.seatsAvailable <= 5 ? "low-seats" : "text-emerald-700"}`}>
          {seatsLabel(event.seatsAvailable)}
        </span>
      </div>
      <h2 className="text-lg font-semibold">{event.name}</h2>
      <p className="text-sm text-slate-600">{event.venue}</p>
      <p className="mt-1 text-sm text-slate-600">
        <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3"><p className="text-xl font-bold">{formatPrice(event.price)}</p><Details event={event}/></div>

      <div className="mt-4 flex items-end gap-2 border-t border-slate-100 pt-4">
        {state === 'open' ? (
          <>
            <div>
              <label htmlFor={pickerId} className="block text-xs font-medium text-slate-500">
                Tickets
              </label>
              {useDropdown ? <select
                id={pickerId}
                value={tickets}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              >
                {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select> : (
                <input
                  id={pickerId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={max}
                  step={1}
                  value={quantity}
                  aria-invalid={!valid}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1 w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                />
              )}
            </div>
            <div className="ml-auto text-right"><p className="mb-1 text-xs text-slate-600">{valid ? 'Total: ' + formatPrice(event.price * tickets) : 'Enter 1–' + max + ' whole tickets'}</p><button
              type="button"
              onClick={() => { setOutcome(undefined); setReview(tickets); }}
              disabled={busy || !valid}
              className="ml-auto rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-60"
            >
              {busy ? 'Booking…' : 'Book'}
            </button></div>
          </>
        ) : (
          <button
            type="button"
            disabled
            className="ml-auto w-full cursor-not-allowed rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500"
          >
            {closedLabel[state]}
          </button>
        )}
      </div>
      {review !== undefined && state === 'open' && createPortal(
        <Dialog title="Review booking" onClose={() => { if (!busy) setReview(undefined); }}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Check your event and ticket quantity before confirming.</p>
            <div className="ah-ticket rounded-lg bg-slate-50 p-4">
              <h3 className="text-xl font-bold">{event.name}</h3>
              <p className="text-sm text-slate-600">{event.venue} · {formatDateTime(event.startsAt)}</p>
              <dl className="mt-4 flex justify-between gap-3"><div><dt className="text-xs text-slate-600">Tickets</dt><dd className="text-xl font-bold">{review}</dd></div><div className="text-right"><dt className="text-xs text-slate-600">Total</dt><dd className="text-xl font-bold">{formatPrice(event.price * review)}</dd></div></dl>
            </div>
            <button type="button" disabled={busy} onClick={() => void book()} className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold disabled:opacity-60">{busy ? 'Booking…' : 'Confirm booking'}</button>
            <button type="button" disabled={busy} onClick={() => setReview(undefined)} className="w-full rounded-lg border border-slate-300 px-4 py-2">Cancel</button>
          </div>
        </Dialog>, document.body)}
      {pass && createPortal(
        <Dialog title="Booking confirmed" onClose={() => setPass(undefined)}>
          <div className="space-y-4">
            <div className="text-center"><span aria-hidden="true" className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-2xl text-emerald-700">✓</span><p className="mt-2 text-2xl font-bold">You're going!</p><p role="status" className="text-sm text-emerald-700">Booked {pass.tickets} {pass.tickets === 1 ? 'ticket' : 'tickets'} for {formatPrice(pass.totalPrice)}</p></div>
            <div className="ah-ticket rounded-lg bg-slate-50 p-4">
              <p className="ah-kicker">EVENTORA. / ADMISSION PASS</p>
              <h3 className="mt-2 text-xl font-bold">{event.name}</h3>
              <p className="text-sm text-slate-600">{event.venue}</p><p className="text-sm text-slate-600">{formatDateTime(event.startsAt)}</p>
              <dl className="mt-4 flex justify-between gap-3"><div><dt className="text-xs text-slate-600">Tickets</dt><dd className="text-xl font-bold">{pass.tickets}</dd></div><div className="text-right"><dt className="text-xs text-slate-600">Booking total</dt><dd className="text-xl font-bold">{formatPrice(pass.totalPrice)}</dd></div></dl>
              <p className="mt-3 break-all text-xs text-slate-600">Booking reference: {pass.id}</p><p className="mt-2 text-sm font-semibold text-emerald-700">Confirmed</p>
            </div>
            <Link to="/bookings" className="block rounded-lg bg-indigo-600 px-4 py-3 text-center font-semibold">View My Bookings</Link>
            <button type="button" onClick={() => setPass(undefined)} className="w-full rounded-lg border border-slate-300 px-4 py-2">Continue exploring</button>
          </div>
        </Dialog>, document.body)}
      {outcome && <Notice kind={outcome.kind} message={outcome.message} className="mt-3" />}
    </article>
  );
}
