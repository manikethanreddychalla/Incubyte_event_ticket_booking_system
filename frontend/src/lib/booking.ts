import type { EventDto } from '../api/types';

/** Most tickets one booking can request from the picker (the API only caps at seats left). */
export const MAX_TICKETS_PER_BOOKING = 10;

export type Availability = 'open' | 'soldOut' | 'started';

/** Mirrors the API's rules so the UI never offers a booking the server would refuse. */
export function availability(event: Pick<EventDto, 'startsAt' | 'seatsAvailable'>, now = new Date()): Availability {
  if (new Date(event.startsAt) <= now) return 'started';
  if (event.seatsAvailable === 0) return 'soldOut';
  return 'open';
}

export const maxTickets = (seatsAvailable: number): number => Math.min(seatsAvailable, MAX_TICKETS_PER_BOOKING);

/** What the card should tell the user, and do, when the API refuses a booking. */
export type Refusal = { message: string; effect?: 'soldOut' | 'started' | 'refresh' };

export function explainRefusal(err: unknown): Refusal {
  const { code, message } = (err ?? {}) as { code?: string; message?: string };
  switch (code) {
    case 'SOLD_OUT':
      return { message: 'Sorry, this event just sold out.', effect: 'soldOut' };
    case 'NOT_ENOUGH_SEATS':
      return { message: `Not enough seats left: ${message}. Choose fewer tickets.`, effect: 'refresh' };
    case 'EVENT_STARTED':
      return { message: 'This event has already started, so booking is closed.', effect: 'started' };
    default:
      return { message: message ?? 'Booking failed. Please try again.' };
  }
}
