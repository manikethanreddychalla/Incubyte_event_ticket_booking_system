# Event Ticket Booking System

Full-stack TDD kata: a REST API (Node + TypeScript + Express + Prisma/SQLite) and a React + Vite + Tailwind SPA.

> Backend complete (auth, events, search, bookings, cancellation). Frontend: auth, protected and admin routes, and the booking dashboard are done; admin event management and My Bookings follow.

## Backend: run locally

```bash
cd backend
cp .env.example .env          # set JWT_SECRET, ADMIN_*, CORS_ORIGIN (comma-separated)
npm install                    # also generates the Prisma client
npx prisma migrate dev         # creates prisma/dev.db
npm run db:seed                # creates/promotes the admin from ADMIN_EMAIL + ADMIN_PASSWORD (safe to re-run)
npm run dev                    # http://localhost:4000/api/health
```

## Frontend: run locally

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000
npm install
npm run dev                    # http://localhost:5173
```

## Running backend and frontend together

Use two terminals:

```bash
# terminal 1: API on :4000
cd backend && npm run dev

# terminal 2: app on :5173
cd frontend && npm run dev
```

Open http://localhost:5173, register an account, or log in as the seeded admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`). The backend's `CORS_ORIGIN` must include `http://localhost:5173` (it does in `.env.example`). If you change either port, update `CORS_ORIGIN` and `VITE_API_URL` to match.

## Tests

```bash
cd backend
npm test                       # runs migrations on prisma/test.db, then Jest + Supertest
npm run test:coverage

cd ../frontend
npm test                       # Vitest + React Testing Library; MSW stands in for the API
npm run test:coverage
```

Frontend tests render the real app with its providers. MSW fails any request that has no handler, so no test can reach a real network.

## Known gaps

- **Entry points aren't tested:** `backend/src/server.ts` and `backend/prisma/seed.ts`. Seeding was checked by hand: running it twice is idempotent and promotes an existing user.
- **Some races aren't tested:** a concurrent event-code change on update (it maps to 409, but no test proves it), and add-seats running at the same moment as a booking. Both rely on single atomic statements. Parallel booking and parallel cancel are covered.
- **The frontend trusts the role it stores:** it reads the role from the stored login response. Editing localStorage only changes what the UI shows, because the API checks the role on every request.

## API so far

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /api/health | none | `{ status: "ok" }` |

Every protected route returns 401 `ACCOUNT_NOT_FOUND` if the token's account has been deleted. The role used is the one stored now, not the one in the token.
| POST | /api/auth/register | none | `{ name, email, password }` → 201 `{ user }` |
| POST | /api/auth/login | none | `{ email, password }` → 200 `{ token, user }` |
| GET | /api/events | user | upcoming events, soonest first |
| POST | /api/events | admin | `{ code, name, venue, category, startsAt, price, seatsAvailable }` → 201 |
| PUT | /api/events/:id | admin | partial update; `seatsAvailable` can't be set here |
| GET | /api/events/search | user | `name`, `venue` (partial, case-insensitive), `category`, `from`/`to` (ISO), `minPrice`/`maxPrice` (rupees); upcoming only |
| DELETE | /api/events/:id | admin | 204; 409 `EVENT_HAS_BOOKINGS` if any booking is confirmed |
| POST | /api/events/:id/add-seats | admin | `{ seats }` (integer ≥ 1) → 200 `{ event }` |
| POST | /api/events/:id/book | user | `{ tickets }` (integer ≥ 1) → 201 `{ booking }`; 409 `NOT_ENOUGH_SEATS` / `SOLD_OUT` / `EVENT_STARTED` |
| GET | /api/bookings/me | user | my bookings, newest first, with an event summary |
| POST | /api/bookings/:id/cancel | owner | 200 `{ booking }`, seats returned; 403 / 404 / 409 `ALREADY_CANCELLED` / `EVENT_STARTED` |

Categories: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`. Event codes are trimmed, upper-cased and unique. Prices are sent and returned in rupees (max 2 decimals) and stored as integer paise. `startsAt` must be in the future on create and update. Sales and cancellations close the moment an event starts.

SQLite allows one writer, so `DATABASE_URL` ends in `?connection_limit=1`: Prisma queues transactions instead of timing out. Overselling is prevented by a conditional seat decrement, proven by a parallel-booking test.

Errors always look like `{ "error": { "code": "...", "message": "..." } }`.
