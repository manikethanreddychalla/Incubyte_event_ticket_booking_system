import { Notice } from './Notice';
import { useId, useState } from 'react';
import { useBookTickets } from '../hooks/useBookTickets';
import type { EventDto } from '../api/types';
import { availability, explainRefusal, maxTickets, type Availability } from '../lib/booking';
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
  const state: Availability = startedOverride ? 'started' : availability(event);
  const max = maxTickets(event.seatsAvailable);
  const pickerId = useId();
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const bookTickets = useBookTickets();

  async function book() {
    setBusy(true);
    setOutcome(undefined);
    try {
      const booking = await bookTickets(event.id, Math.min(tickets, max));
      const word = booking.tickets === 1 ? 'ticket' : 'tickets';
      setOutcome({ kind: 'success', message: `Booked ${booking.tickets} ${word} for ${formatPrice(booking.totalPrice)}` });
      onSeatsChange?.(event.seatsAvailable - booking.tickets);
      setTickets(1);
    } catch (err) {
      const refusal = explainRefusal(err);
      setOutcome({ kind: 'error', message: refusal.message });
      if (refusal.effect === 'soldOut') onSeatsChange?.(0);
      if (refusal.effect === 'started') setStartedOverride(true);
      if (refusal.effect === 'refresh') onStale?.();
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="ah-interactive flex flex-col overflow-hidden rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="ah-poster" data-category={event.category} aria-hidden="true"><span>LIVE / {event.code}</span></div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {formatCategory(event.category)}
        </span>
        <span className={`text-xs font-medium ${soldOut ? 'text-red-600' : 'text-emerald-700'}`}>
          {seatsLabel(event.seatsAvailable)}
        </span>
      </div>
      <h2 className="text-lg font-semibold">{event.name}</h2>
      <p className="text-sm text-slate-600">{event.venue}</p>
      <p className="mt-1 text-sm text-slate-600">
        <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
      </p>
      <p className="mt-3 text-xl font-bold">{formatPrice(event.price)}</p>

      <div className="mt-4 flex items-end gap-2 border-t border-slate-100 pt-4">
        {state === 'open' ? (
          <>
            <div>
              <label htmlFor={pickerId} className="block text-xs font-medium text-slate-500">
                Tickets
              </label>
              <select
                id={pickerId}
                value={Math.min(tickets, max)}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="mt-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              >
                {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="ml-auto text-right"><p className="mb-1 text-xs text-slate-600">Total: {formatPrice(event.price * Math.min(tickets, max))}</p><button
              type="button"
              onClick={() => void book()}
              disabled={busy}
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
      {outcome && <Notice kind={outcome.kind} message={outcome.message} className="mt-3" />}
    </article>
  );
}
