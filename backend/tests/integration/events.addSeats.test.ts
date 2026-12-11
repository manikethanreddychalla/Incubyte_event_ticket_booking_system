import request from 'supertest';
import { app } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { disconnectDb, resetDb } from '../helpers/db';
import { createEvent, resetDbWithKnownUsers } from '../helpers/factories';

const adminAuth = () => bearerFor('admin-1', 'ADMIN');
const addSeats = (id: string, body: unknown, auth = adminAuth()) =>
  request(app).post(`/api/events/${id}/add-seats`).set('Authorization', auth).send(body as object);

describe('POST /api/events/:id/add-seats', () => {
  beforeEach(resetDbWithKnownUsers);
  afterAll(disconnectDb);

  it('adds seats to the event and responds 200 with the updated event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, { seats: 25 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: event.id, seatsAvailable: 35 });
  });

  it.each([
    ['seats is 0', { seats: 0 }],
    ['seats is negative', { seats: -3 }],
    ['seats is not a whole number', { seats: 2.5 }],
    ['seats is a string', { seats: '5' }],
    ['seats is missing', {}],
  ])('responds 400 and leaves seats unchanged when %s', async (_case, body) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const after = await request(app).get('/api/events').set('Authorization', adminAuth());
    expect(after.body.events[0].seatsAvailable).toBe(10);
  });

  it('responds 404 when the event does not exist', async () => {
    const res = await addSeats('00000000-0000-0000-0000-000000000000', { seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('responds 403 when a USER tries to add seats', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, { seats: 5 }, bearerFor('user-1', 'USER'));

    expect(res.status).toBe(403);
  });
});
