import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearerFor } from '../helpers/auth';
import { disconnectDb, resetDb } from '../helpers/db';
import { createBooking, createEvent, createUser } from '../helpers/factories';

describe('a valid token for a user who no longer exists', () => {
  beforeEach(resetDb);
  afterAll(disconnectDb);

  it.each([
    ['GET', '/api/events'],
    ['GET', '/api/events/search'],
    ['GET', '/api/bookings/me'],
    ['POST', '/api/events/:eventId/book'],
    ['POST', '/api/bookings/:bookingId/cancel'],
    ['POST', '/api/events'],
    ['PUT', '/api/events/:eventId'],
    ['DELETE', '/api/events/:eventId'],
    ['POST', '/api/events/:eventId/add-seats'],
  ])('gets 401 ACCOUNT_NOT_FOUND on %s %s', async (method, path) => {
    const ghost = await createUser({ role: 'ADMIN' });
    const event = await createEvent();
    const booking = await createBooking({ userId: ghost.id, eventId: event.id });
    const auth = bearerFor(ghost.id, 'ADMIN');
    await prisma.user.delete({ where: { id: ghost.id } });

    const url = path.replace(':eventId', event.id).replace(':bookingId', booking.id);
    const res = await request(app)
      [method.toLowerCase() as 'get' | 'post' | 'put' | 'delete'](url)
      .set('Authorization', auth)
      .send({ tickets: 1, seats: 1, name: 'X' });

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'ACCOUNT_NOT_FOUND',
      message: 'The account for this token no longer exists',
    });
  });
});
