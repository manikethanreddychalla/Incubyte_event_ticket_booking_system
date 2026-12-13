import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema,
  searchEventsSchema,
} from '../src/modules/events/events.schemas';
import { toCents } from '../src/modules/events/events.mapper';
import { NotFoundError, ConflictError, ValidationError } from '../src/lib/errors';

const fields = 'id,code,name,venue,description,posterUrl,category,startsAt,priceCents/100.0 AS price,seatsAvailable';
const missing = () => new NotFoundError('EVENT_NOT_FOUND', 'Event not found');

export async function search(db: D1Database, query: unknown) {
  const f = searchEventsSchema.parse(query);
  const conditions = ['startsAt > ?'];
  const values: (string | number)[] = [new Date().toISOString()];
  function add(filter: string, value: string | number) {
    conditions.push(filter);
    values.push(value);
  }
  if (f.name) add('name LIKE ?', '%' + f.name + '%');
  if (f.venue) add('venue LIKE ?', '%' + f.venue + '%');
  if (f.category) add('category=?', f.category);
  if (f.from) add('startsAt>=?', new Date(f.from).toISOString());
  if (f.to) add('startsAt<=?', new Date(f.to).toISOString());
  if (f.minPrice !== undefined) add('priceCents>=?', toCents(f.minPrice));
  if (f.maxPrice !== undefined) add('priceCents<=?', toCents(f.maxPrice));
  const rows = await db
    .prepare(`SELECT ${fields} FROM events WHERE ${conditions.join(' AND ')} ORDER BY startsAt`)
    .bind(...values)
    .all();
  return { events: rows.results };
}

export async function save(db: D1Database, body: unknown, id?: string) {
  const { price, startsAt, ...rest } = id
    ? updateEventSchema.parse(body)
    : createEventSchema.parse(body);
  if (startsAt && Date.parse(startsAt) <= Date.now())
    throw new ValidationError('startsAt: must be in the future');
  // Only keys from the shared Zod schemas can become SQL identifiers.
  const data = {
    ...rest,
    ...(price !== undefined && { priceCents: toCents(price) }),
    ...(startsAt && { startsAt: new Date(startsAt).toISOString() }),
  };
  const keys = Object.keys(data);
  const sql = id
    ? `UPDATE events SET ${keys.map((k) => k + '=?')} WHERE id=?`
    : `INSERT INTO events(${keys},id) VALUES(${keys.map(() => '?')},?)`;
  try {
    const event = await db
      .prepare(sql + ' RETURNING ' + fields)
      .bind(...Object.values(data), id ?? crypto.randomUUID())
      .first();
    if (!event) throw missing();
    return { event };
  } catch (e) {
    if (String(e).includes('UNIQUE constraint failed: events.code'))
      throw new ConflictError('EVENT_CODE_TAKEN', 'An event with this code already exists');
    throw e;
  }
}

export async function addSeats(db: D1Database, id: string, body: unknown) {
  const { seats } = addSeatsSchema.parse(body);
  const event = await db
    .prepare('UPDATE events SET seatsAvailable=seatsAvailable+? WHERE id=? RETURNING ' + fields)
    .bind(seats, id)
    .first();
  if (!event) throw missing();
  return { event };
}

export async function remove(db: D1Database, id: string) {
  const deleted = await db
    .prepare(
      "DELETE FROM events WHERE id=? AND NOT EXISTS (SELECT 1 FROM bookings WHERE eventId=events.id AND status='CONFIRMED') RETURNING id",
    )
    .bind(id)
    .first();
  if (deleted) return new Response(null, { status: 204 });
  if (!(await db.prepare('SELECT id FROM events WHERE id=?').bind(id).first())) throw missing();
  throw new ConflictError(
    'EVENT_HAS_BOOKINGS',
    'This event has confirmed bookings and cannot be deleted',
  );
}
