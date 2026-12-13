import request from 'supertest';
import { app, createApp } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { fixedClock } from '../helpers/clock';
import { disconnectDb, resetDb } from '../helpers/db';
import { resetDbWithKnownUsers } from '../helpers/factories';

const validEvent = {
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Gachibowli Stadium',
  category: 'CONCERT',
  startsAt: '2030-03-20T19:30:00.000Z',
  price: 1499.5,
  seatsAvailable: 200,
};

const adminAuth = () => bearerFor('admin-1', 'ADMIN');

describe('POST /api/events', () => {
  beforeEach(resetDbWithKnownUsers);
  afterAll(disconnectDb);
  it('stores optional listing details and rejects unsafe poster URLs', async () => {
    const post = (posterUrl: string) => request(app).post('/api/events').set('Authorization', adminAuth())
      .send({...validEvent, description:'Live jazz',posterUrl});
    expect((await post('javascript:alert(1)')).status).toBe(400);
    const posterUrl = 'https://example.org/a.jpg';
    const res = await post(posterUrl);
    expect(res.body.event).toMatchObject({posterUrl,description:'Live jazz'});
    const edit = await request(app).put('/api/events/'+res.body.event.id).set('Authorization',adminAuth())
      .send({posterUrl:null});
    expect(edit.body.event.description).toBe('Live jazz');
    expect(edit.body.event.posterUrl).toBeFalsy();
  });

  it('lets an admin create an event and responds 201 with it', async () => {
    const res = await request(app).post('/api/events').set('Authorization', adminAuth()).send(validEvent);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({ id: expect.any(String), ...validEvent });
  });

  it('responds 401 when no token is sent', async () => {
    const res = await request(app).post('/api/events').send(validEvent);

    expect(res.status).toBe(401);
  });

  it('responds 403 when a USER tries to create an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', bearerFor('user-1', 'USER'))
      .send(validEvent);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it.each([
    ['code is missing', { code: undefined }, 'code'],
    ['code is blank', { code: '   ' }, 'code'],
    ['name is missing', { name: undefined }, 'name'],
    ['venue is missing', { venue: undefined }, 'venue'],
    ['category is not supported', { category: 'CIRCUS' }, 'category'],
    ['startsAt is not a date', { startsAt: 'next friday' }, 'startsAt'],
    ['startsAt is missing', { startsAt: undefined }, 'startsAt'],
    ['price is negative', { price: -1 }, 'price'],
    ['price is not a number', { price: 'free' }, 'price'],
    ['price has more than 2 decimals', { price: 10.555 }, 'price'],
    ['seatsAvailable is negative', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['seatsAvailable is not a whole number', { seatsAvailable: 10.5 }, 'seatsAvailable'],
    ['seatsAvailable is missing', { seatsAvailable: undefined }, 'seatsAvailable'],
  ])('responds 400 when %s', async (_case, override, field) => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth())
      .send({ ...validEvent, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain(field);
  });

  it('responds 409 when the event code is already used, ignoring case and spaces', async () => {
    await request(app).post('/api/events').set('Authorization', adminAuth()).send(validEvent);

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth())
      .send({ ...validEvent, code: ' rock-2027 ', name: 'Another Rock Night' });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'EVENT_CODE_TAKEN',
      message: 'An event with code ROCK-2027 already exists',
    });
  });

  it.each([
    ['in the past', '2030-03-20T19:30:01.000Z'],
    ['exactly now', '2030-03-20T19:30:00.000Z'],
  ])('responds 400 when startsAt is %s', async (_case, now) => {
    const appAt = createApp({ clock: fixedClock(now) });

    const res = await request(appAt).post('/api/events').set('Authorization', adminAuth()).send(validEvent);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({ code: 'VALIDATION_ERROR', message: 'startsAt: must be in the future' });
  });
});
