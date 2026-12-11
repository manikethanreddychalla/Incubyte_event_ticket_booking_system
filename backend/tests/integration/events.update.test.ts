import request from 'supertest';
import { app, createApp } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { fixedClock } from '../helpers/clock';
import { disconnectDb, resetDb } from '../helpers/db';
import { createEvent, resetDbWithKnownUsers } from '../helpers/factories';

const adminAuth = () => bearerFor('admin-1', 'ADMIN');

describe('PUT /api/events/:id', () => {
  beforeEach(resetDbWithKnownUsers);
  afterAll(disconnectDb);

  it('applies a partial update and leaves other fields untouched', async () => {
    const event = await createEvent({ code: 'JAZZ-1', name: 'Jazz Evening', priceCents: 80000 });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth())
      .send({ name: 'Late Jazz Evening', price: 950 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: event.id,
      code: 'JAZZ-1',
      name: 'Late Jazz Evening',
      venue: event.venue,
      price: 950,
      seatsAvailable: event.seatsAvailable,
    });
  });

  it('responds 409 when changing the code to one another event already uses', async () => {
    await createEvent({ code: 'TAKEN-1' });
    const event = await createEvent({ code: 'MINE-1' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth())
      .send({ code: 'taken-1' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('allows re-sending the event\'s own code', async () => {
    const event = await createEvent({ code: 'MINE-1' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth())
      .send({ code: 'mine-1', venue: 'HITEX Exhibition Centre' });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ code: 'MINE-1', venue: 'HITEX Exhibition Centre' });
  });

  it('responds 404 when the event does not exist', async () => {
    const res = await request(app)
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', adminAuth())
      .send({ name: 'Ghost Gig' });

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: 'EVENT_NOT_FOUND', message: 'Event not found' });
  });

  it.each([
    ['a field is invalid', { category: 'CIRCUS' }, 'category'],
    ['it tries to set seatsAvailable directly', { seatsAvailable: 5000 }, 'seatsAvailable'],
    ['the body has no fields to change', {}, 'at least one field'],
  ])('responds 400 when %s', async (_case, body, hint) => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', adminAuth()).send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain(hint);
  });

  it('responds 403 when a USER tries to update an event', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', bearerFor('user-1', 'USER'))
      .send({ name: 'Hijacked' });

    expect(res.status).toBe(403);
  });

  it('responds 400 when moving startsAt to now or earlier', async () => {
    const event = await createEvent({ startsAt: new Date('2030-05-01T10:00:00.000Z') });
    const appAt = createApp({ clock: fixedClock('2030-04-01T10:00:00.000Z') });

    const res = await request(appAt)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth())
      .send({ startsAt: '2030-04-01T10:00:00.000Z' });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('startsAt: must be in the future');
  });
});
