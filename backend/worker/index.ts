import { googleLogin } from './google';
import { ZodError } from 'zod';
import { AppError, ForbiddenError, NotFoundError, ValidationError } from '../src/lib/errors';
import { authenticate, login, register, type Env } from './auth';
import { book, cancel, history } from './bookings';
import { search, save, addSeats, remove } from './events';

const json = (data: unknown, status = 200) => Response.json(data, { status });
async function route(req: Request, env: Env) {
  const url = new URL(req.url);
  const path = req.method + ' ' + url.pathname;
  const db = env.DB;
  const body = () =>
    req.json().catch(() => {
      throw new AppError(400, 'MALFORMED_JSON', 'Request body is not valid JSON');
    });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (path === 'GET /api/health') return json({ status: 'ok' });
  if (path === 'POST /api/auth/register') return json(await register(env, await body()), 201);
  if (path === 'POST /api/auth/google') return json(await googleLogin(env, await body()));
  if (path === 'POST /api/auth/login') return json(await login(env, await body()));
  const user = await authenticate(env, req);
  if (path === 'GET /api/events') return json(await search(db, {}));
  if (path === 'GET /api/events/search')
    return json(await search(db, Object.fromEntries(url.searchParams)));
  if (path === 'GET /api/bookings/me') return json(await history(db, user.id));
  const buy = path.match(/^POST \/api\/events\/([^/]+)\/book$/);
  if (buy) return json(await book(db, user.id, buy[1], await body()), 201);
  const revoke = path.match(/^POST \/api\/bookings\/([^/]+)\/cancel$/);
  if (revoke) return json(await cancel(db, user.id, revoke[1]));
  if (user.role !== 'ADMIN') throw new ForbiddenError('Admin access required');
  if (path === 'POST /api/events') return json(await save(db, await body()), 201);
  const edit = path.match(/^(PUT|DELETE) \/api\/events\/([^/]+)$/);
  if (edit)
    return req.method === 'DELETE'
      ? remove(db, edit[2])
      : json(await save(db, await body(), edit[2]));
  const seats = path.match(/^POST \/api\/events\/([^/]+)\/add-seats$/);
  if (seats) return json(await addSeats(db, seats[1], await body()));
  throw new NotFoundError('NOT_FOUND', 'Route not found');
}

function failure(error: unknown) {
  if (error instanceof ZodError)
    error = new ValidationError(
      error.issues.map((i) => [i.path.join('.'), i.message].filter(Boolean).join(': ')).join('; '),
    );
  const { code, message, status } =
    error instanceof AppError ? error : new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
  return json({ error: { code, message } }, status);
}

export default {
  async fetch(req: Request, env: Env) {
    const response = await route(req, env).catch(failure);
    response.headers.set('Vary', 'Origin');
    response.headers.set('Cache-Control', 'no-store');
    const origin = req.headers.get('Origin');
    if (
      origin &&
      env.CORS_ORIGIN?.split(',')
        .map((s) => s.trim())
        .includes(origin)
    ) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    }
    return response;
  },
};
