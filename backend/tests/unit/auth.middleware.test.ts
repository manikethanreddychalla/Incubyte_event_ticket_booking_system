import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createAuthenticate, type FindAuthUser } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { bearerFor } from '../helpers/auth';

/** A throwaway app so the middleware is tested in isolation from any real route. */
/** In-memory accounts stand in for the database. */
const accounts: Record<string, 'USER' | 'ADMIN'> = { 'admin-1': 'ADMIN', 'user-1': 'USER' };
const findUser: FindAuthUser = async (id) => (accounts[id] ? { id, role: accounts[id] } : null);
const authenticate = createAuthenticate(findUser);

function buildApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user });
  });
  app.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('authenticate middleware', () => {
  const app = buildApp();

  it('responds 401 when no Authorization header is sent', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'UNAUTHENTICATED',
      message: 'Authentication token is missing',
    });
  });

  it('lets a request with a valid bearer token through and exposes the user', async () => {
    const res = await request(app).get('/protected').set('Authorization', bearerFor('admin-1', 'ADMIN'));

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'admin-1', role: 'ADMIN' });
  });

  it.each([
    ['a non-Bearer scheme', `Basic ${Buffer.from('a:b').toString('base64')}`],
    ['a token that is not a JWT', 'Bearer not-a-jwt'],
    ['a token signed with another secret', `Bearer ${jwt.sign({ role: 'ADMIN' }, 'attacker-secret', { subject: 'user-1' })}`],
    ['an empty bearer token', 'Bearer '],
  ])('responds 401 for %s', async (_case, header) => {
    const res = await request(app).get('/protected').set('Authorization', header);

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'INVALID_TOKEN',
      message: 'Authentication token is invalid',
    });
  });

  it('responds 401 TOKEN_EXPIRED for an expired token so clients know to log in again', async () => {
    const res = await request(app).get('/protected').set('Authorization', bearerFor('user-1', 'USER', '-10s'));

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'TOKEN_EXPIRED',
      message: 'Authentication token has expired',
    });
  });
});

describe('requireAdmin middleware', () => {
  const app = buildApp();

  it('responds 403 when a USER calls an admin-only route', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', bearerFor('user-1', 'USER'));

    expect(res.status).toBe(403);
    expect(res.body.error).toEqual({
      code: 'FORBIDDEN',
      message: 'Admin access is required',
    });
  });

  it('lets an ADMIN through', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', bearerFor('admin-1', 'ADMIN'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
