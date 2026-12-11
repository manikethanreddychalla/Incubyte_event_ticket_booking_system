import request from 'supertest';
import { createApp } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { fixedClock } from '../helpers/clock';
import { disconnectDb, resetDb } from '../helpers/db';
import { createEvent, resetDbWithKnownUsers } from '../helpers/factories';

const NOW = '2027-06-15T12:00:00.000Z';
const app = createApp({ clock: fixedClock(NOW) });
const userAuth = () => bearerFor('user-1', 'USER');

describe('GET /api/events', () => {
  beforeEach(resetDbWithKnownUsers);
  afterAll(disconnectDb);

  it('lists upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', startsAt: new Date('2027-09-01T10:00:00.000Z') });
    await createEvent({ code: 'SOONER', startsAt: new Date('2027-07-01T10:00:00.000Z') });

    const res = await request(app).get('/api/events').set('Authorization', userAuth());

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOONER', 'LATER']);
  });

  it('leaves out events that already started, including one starting exactly now', async () => {
    await createEvent({ code: 'PAST', startsAt: new Date('2027-06-01T10:00:00.000Z') });
    await createEvent({ code: 'STARTING-NOW', startsAt: new Date(NOW) });
    await createEvent({ code: 'FUTURE', startsAt: new Date('2027-06-15T12:00:01.000Z') });

    const res = await request(app).get('/api/events').set('Authorization', userAuth());

    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['FUTURE']);
  });

  it('responds 401 when no token is sent', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});
