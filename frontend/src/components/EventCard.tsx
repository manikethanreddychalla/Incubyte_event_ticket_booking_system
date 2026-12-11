import type { EventDto } from '../api/types';
import { formatCategory, formatDateTime, formatPrice, seatsLabel } from '../lib/format';

export function EventCard({ event }: { event: EventDto }) {
  const soldOut = event.seatsAvailable === 0;
  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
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
    </article>
  );
}
