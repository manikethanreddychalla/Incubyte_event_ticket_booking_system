import { bookTicketsSchema } from '../src/modules/bookings/bookings.schemas';
import {
  alreadyCancelled,
  assertCancellable,
  bookingRejection,
} from '../src/modules/bookings/bookings.rules';
import { NotFoundError } from '../src/lib/errors';

const columns =
  'id,userId,eventId,tickets,totalPriceCents/100.0 AS totalPrice,status,bookedAt,cancelledAt';
const now = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export async function book(db: D1Database, user: string, id: string, body: unknown) {
  const { tickets } = bookTicketsSchema.parse(body);
  // The trigger and price snapshot share this statement's transaction and clock.
  const booking = await db
    .prepare(
      `INSERT INTO bookings(id,userId,eventId,tickets,totalPriceCents,bookedAt)
 SELECT ?,?,id,?3,priceCents*?3,${now} FROM events
 WHERE id=?4 AND startsAt>${now} AND seatsAvailable>=?3 RETURNING ${columns}`,
    )
    .bind(crypto.randomUUID(), user, tickets, id)
    .first();
  if (booking) return { booking };
  const event = await db
    .prepare('SELECT startsAt,seatsAvailable FROM events WHERE id=?')
    .bind(id)
    .first<{ startsAt: string; seatsAvailable: number }>();
  if (!event) throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
  throw bookingRejection({ ...event, startsAt: new Date(event.startsAt) }, new Date());
}

export async function cancel(db: D1Database, user: string, id: string) {
  const booking = await db
    .prepare(
      `UPDATE bookings SET status='CANCELLED',cancelledAt=${now}
 WHERE id=? AND userId=? AND status='CONFIRMED'
 AND EXISTS (SELECT 1 FROM events WHERE id=bookings.eventId AND startsAt>${now})
 RETURNING ${columns}`,
    )
    .bind(id, user)
    .first();
  if (booking) return { booking };
  const row = await db
    .prepare('SELECT userId,startsAt FROM bookings b JOIN events e ON e.id=b.eventId WHERE b.id=?')
    .bind(id)
    .first<{ userId: string; startsAt: string }>();
  if (!row) throw new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
  assertCancellable(
    { userId: row.userId, event: { startsAt: new Date(row.startsAt) } },
    user,
    new Date(),
  );
  throw alreadyCancelled();
}

export async function history(db: D1Database, user: string) {
  const { results } = await db
    .prepare(
      `SELECT b.*,e.code,e.name,e.venue,e.category,e.startsAt
 FROM (SELECT ${columns} FROM bookings WHERE userId=?) b JOIN events e ON e.id=b.eventId ORDER BY bookedAt DESC`,
    )
    .bind(user)
    .all();
  return {
    bookings: results.map(({ code, name, venue, category, startsAt, ...booking }) => ({
      ...booking,
      event: { id: booking.eventId, code, name, venue, category, startsAt },
    })),
  };
}
