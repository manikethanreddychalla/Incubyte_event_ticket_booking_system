import type { EventDto } from '../api/types';
import { toOffsetIso } from './dates';

/** The admin event form as typed (strings throughout). */
export type EventFormValues = {
  description?: string;
  posterUrl?: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  /** datetime-local value, in the admin's local time. */
  startsAt: string;
  price: string;
  seatsAvailable: string;
};

export type EventField = keyof EventFormValues;
export const EVENT_FIELDS: readonly EventField[] = ['description', 'posterUrl', 'code', 'name', 'venue', 'category', 'startsAt', 'price', 'seatsAvailable'];

export const emptyEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  price: '',
  seatsAvailable: '',
};

const PRICE = /^\d+(\.\d{1,2})?$/;
const WHOLE = /^\d+$/;

/** Same rules as the API's create/update schemas; seats only matter when creating. */
export function validateEventForm(values: EventFormValues, { withSeats }: { withSeats: boolean }, now = new Date()) {
  const errors: Partial<Record<EventField, string>> = {};
  if (values.posterUrl?.trim() && !values.posterUrl.startsWith('data:image/jpeg;base64,')) {
    try {
      const url = new URL(values.posterUrl.trim());
      if(url.protocol !== 'https:' || url.username || url.password) throw new Error();
    } catch { errors.posterUrl = 'Enter an HTTPS image URL without credentials'; }
  }
  if (!values.code.trim()) errors.code = 'Code is required';
  if (!values.name.trim()) errors.name = 'Name is required';
  if (!values.venue.trim()) errors.venue = 'Venue is required';
  if (!values.category) errors.category = 'Choose a category';
  if (!values.startsAt) errors.startsAt = 'Start date and time is required';
  else if (new Date(values.startsAt) <= now) errors.startsAt = 'Start must be in the future';
  if (!values.price.trim()) errors.price = 'Price is required';
  else if (!PRICE.test(values.price.trim())) errors.price = 'Price must be 0 or more, with at most 2 decimal places';
  if (withSeats) {
    if (!values.seatsAvailable.trim()) errors.seatsAvailable = 'Seats is required';
    else if (!WHOLE.test(values.seatsAvailable.trim())) errors.seatsAvailable = 'Seats must be a whole number, 0 or more';
  }
  return errors;
}

/** The request body: code upper-cased, start time in local time with its offset, numbers as numbers. */
export function toEventPayload(values: EventFormValues, { withSeats }: { withSeats: boolean }) {
  return {
    ...(values.description !== undefined && {description: values.description.trim() || null}),
    ...(values.posterUrl !== undefined && {posterUrl: values.posterUrl.trim() || null}),
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    startsAt: toOffsetIso(new Date(values.startsAt)),
    price: Number(values.price.trim()),
    ...(withSeats && { seatsAvailable: Number(values.seatsAvailable.trim()) }),
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** An event's values for the edit form; startsAt becomes a local datetime-local string. */
export function eventToForm(event: EventDto): EventFormValues {
  const d = new Date(event.startsAt);
  return {
    description: event.description ?? undefined,
    posterUrl: event.posterUrl ?? undefined,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  };
}
