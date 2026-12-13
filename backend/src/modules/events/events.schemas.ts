import { z } from 'zod';

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;

// A 60 KB JPEG fits in the default Express JSON body alongside the listing.
const jpegPrefix = 'data:image/jpeg;base64,';
function validPoster(value: string) {
  if (value.startsWith(jpegPrefix)) {
    const encoded = value.slice(jpegPrefix.length);
    if (encoded.length > 80000 || encoded.length % 4 !== 0) return false;
    try {
      const bytes = atob(encoded);
      return bytes.startsWith('\xff\xd8\xff') && bytes.endsWith('\xff\xd9') && btoa(bytes) === encoded;
    } catch { return false; }
  }
  if (value.length > 2048 || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}

export const createEventSchema = z.object({
  code: z.string().trim().min(1).toUpperCase(),
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  description: z.string().trim().max(2000).nullable().optional(),
  posterUrl: z.string().trim().refine(validPoster, 'Use a public HTTPS URL or a JPEG upload up to 60 KB').nullable().optional(),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.iso.datetime({ offset: true }),
  price: z.number().nonnegative().refine(hasAtMostTwoDecimals, 'must have at most 2 decimal places'),
  seatsAvailable: z.number().int().nonnegative(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

/** Every field optional; seats change only through add-seats, bookings and cancellations. */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .strict()
  .refine((fields) => Object.keys(fields).length > 0, 'Provide at least one field to update');

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

const optionalText = z.string().trim().min(1).optional();

/** A rupee amount from the query string: digits with up to 2 decimals ("" and "abc" are rejected). */
const priceQuery = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, 'must be a non-negative amount with at most 2 decimal places')
  .transform(Number);

export const searchEventsSchema = z.object({
  name: optionalText,
  venue: optionalText,
  category: z.enum(EVENT_CATEGORIES).optional(),
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  minPrice: priceQuery.optional(),
  maxPrice: priceQuery.optional(),
})
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, 'minPrice must not exceed maxPrice')
  .refine((q) => !q.from || !q.to || new Date(q.from) <= new Date(q.to), 'from must not be after to');

export type EventSearchFilters = z.infer<typeof searchEventsSchema>;

export const addSeatsSchema = z.object({ seats: z.number().int().min(1) });
