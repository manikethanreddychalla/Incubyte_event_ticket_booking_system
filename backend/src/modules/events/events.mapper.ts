import type { Event } from '@prisma/client';

/** The event as the API exposes it: price in major units, ISO dates, no bookkeeping columns. */
export type EventDto = {
  id: string;
  code: string;
  name: string;
  venue: string;
  description?: string | null;
  posterUrl?: string | null;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
};

export const toCents = (price: number): number => Math.round(price * 100);

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    ...(event.description && { description:event.description }),
    ...(event.posterUrl && { posterUrl:event.posterUrl }),
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: event.priceCents / 100,
    seatsAvailable: event.seatsAvailable,
  };
}
