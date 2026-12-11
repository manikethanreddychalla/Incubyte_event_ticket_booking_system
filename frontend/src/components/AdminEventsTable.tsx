import type { EventDto } from '../api/types';
import { formatCategory, formatDateTime, formatPrice } from '../lib/format';

type Props = {
  events: EventDto[];
  onEdit: (event: EventDto) => void;
  onAddSeats: (event: EventDto) => void;
  onDelete: (event: EventDto) => void;
};

const actionClass =
  'rounded-md px-2 py-1 text-xs font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500';

export function AdminEventsTable({ events, onEdit, onAddSeats, onDelete }: Props) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <caption className="sr-only">Upcoming events</caption>
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3">Event</th>
            <th scope="col" className="px-4 py-3">Code</th>
            <th scope="col" className="px-4 py-3">Venue</th>
            <th scope="col" className="px-4 py-3">Category</th>
            <th scope="col" className="px-4 py-3">Starts</th>
            <th scope="col" className="px-4 py-3 text-right">Price</th>
            <th scope="col" className="px-4 py-3 text-right">Seats</th>
            <th scope="col" className="px-4 py-3 text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id} className="align-middle">
              <th scope="row" className="px-4 py-3 text-left font-semibold text-slate-900">
                {event.name}
              </th>
              <td className="px-4 py-3 font-mono text-xs">{event.code}</td>
              <td className="px-4 py-3">{event.venue}</td>
              <td className="px-4 py-3">{formatCategory(event.category)}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDateTime(event.startsAt)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right">{formatPrice(event.price)}</td>
              <td className="px-4 py-3 text-right">{event.seatsAvailable}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <button type="button" aria-label={`Edit ${event.name}`} onClick={() => onEdit(event)} className={`${actionClass} text-indigo-700`}>
                  Edit
                </button>
                <button type="button" aria-label={`Add seats to ${event.name}`} onClick={() => onAddSeats(event)} className={`${actionClass} text-slate-700`}>
                  Add seats
                </button>
                <button type="button" aria-label={`Delete ${event.name}`} onClick={() => onDelete(event)} className={`${actionClass} text-red-700`}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
