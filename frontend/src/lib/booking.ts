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
