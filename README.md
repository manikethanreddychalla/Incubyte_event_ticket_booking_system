# Eventora – Event Ticket Booking System

A full-stack, role-based event-ticket booking application built for the Incubyte TDD kata. Users can register, log in, browse and search upcoming events, book available tickets and cancel eligible bookings. Admins can create, edit and delete events, and add seats.

## Tech stack and rationale

| Layer | Technology | Why |
| --- | --- | --- |
| Backend | Node.js, TypeScript, Express 5 | Typed, straightforward REST endpoints and small, testable modules |
| Validation | Zod | Runtime input checks and consistent 400 responses |
| Persistence | Prisma 6, SQLite | Real relational database, migrations and atomic conditional writes; simple local setup |
| Authentication | bcryptjs, signed JWT | Password hashes and stateless bearer-token authentication |
| Frontend | React 19, TypeScript, Vite 8 | Fast SPA development, typed API calls and component composition |
| Styling | HTML5, CSS3, Tailwind CSS 4 | Responsive layouts and reusable utility classes |
| Backend tests | Jest, Supertest, test SQLite database | Tests of real HTTP status codes, authorization and persistence |
| Frontend tests | Vitest, React Testing Library, MSW | Behavior-focused component tests without a live API |

## Features

- Registration and login with USER and ADMIN roles; protected routes and server-side role checks.
- Upcoming events dashboard with name, venue, category, date and price filters.
- Ticket booking with current availability, event-start and integer ticket-count rules.
- My Bookings view, newest first, with cancellation confirmation and seat restoration.
- Admin event CRUD, unique event codes, seat additions and friendly API refusal states.
- Responsive navigation, loading, empty and retryable error states, form validation and keyboard dismissal of dialogs.

## Architecture

`backend/src/app.ts` is the composition root: it builds Express and injects a Prisma client and a `Clock` into the event and booking services. Express routes connect **authentication/authorization + Zod validation → controllers → services/rules → Prisma/SQLite**. Controllers shape request and response data; services enforce business rules; middleware handles authentication and translates domain errors to one JSON error format.

The `Clock` abstraction in `backend/src/lib/clock.ts` has a `now(): Date` method. A system implementation is used in production; tests inject a deterministic clock for boundaries such as “event starts now” without relying on wall-clock timing.

**Overbooking prevention:** the booking service executes a transaction containing an `updateMany` with `seatsAvailable >= tickets` and `startsAt > now` in its WHERE clause, decrementing only if the condition matches, followed by booking creation. There is no race-prone separate availability check and decrement. If creation fails, the transaction rolls back. Cancellation likewise conditionally changes only CONFIRMED bookings, returning seats once. Event deletion is conditional on no confirmed bookings. SQLite serializes writers and the configured `connection_limit=1` avoids competing write connections.

The frontend uses React Router, an authentication context with a bearer-token API client, hooks for fetching/mutations, components for forms/dialogs, and shared validation/formatting helpers. A 401 to an authenticated request logs out the client.

## Fresh-clone setup

**Prerequisites:** Git, Node.js 22+, npm, a local terminal, and free local ports 4000 and 5173. Commands below use a POSIX shell (macOS/Linux/Git Bash); on Windows PowerShell, use `Copy-Item` rather than `cp`.

```bash
git clone https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system.git
cd Incubyte_event_ticket_booking_system
```

### Backend (terminal 1)

```bash
cd backend
cp .env.example .env
# Edit .env: set a strong JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
# DATABASE_URL="file:./dev.db?connection_limit=1"
# CORS_ORIGIN="http://localhost:5173"
npm ci
npx prisma migrate dev
npm run db:seed
npm run dev
```

Check `http://localhost:4000/api/health`; it should return `{"status":"ok"}`. Running `npm run db:seed` again is safe: it promotes an existing account at `ADMIN_EMAIL` and does **not** reset that account's password. For an existing matching account, use the account's existing password; for a new account, use `ADMIN_PASSWORD`.

### Frontend (terminal 2, from the repository root)

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:4000
npm ci
npm run dev
```

Open `http://localhost:5173`. Register a user, or sign in with the seeded admin credentials. Restart the Vite development server after changing its environment. If you change ports, update `VITE_API_URL` and the backend `CORS_ORIGIN` allowlist.

### Build and test

```bash
cd backend
npm run build
npm test
npm run test:coverage
cd ../frontend
npm run build
npm test
npm run test:coverage
```

The backend's `pretest` script migrates its separate `prisma/test.db`; its coverage command reads `backend/.env.test`, so run `npm test` before `npm run test:coverage` on a new checkout. The frontend uses MSW to stub network responses in tests. A GitHub Actions workflow in `.github/workflows/assessment-check.yml` is provided to exercise a fresh checkout and both suites. **Actual execution evidence:** [test report](docs/test-report.md). Results that have not run must not be counted as passing.

## API reference

All paths are relative to the backend origin (default `http://localhost:4000`). Protected routes use `Authorization: Bearer <JWT>`. Responses are JSON except successful deletion (empty 204). Invalid bodies and queries return 400 `VALIDATION_ERROR`. Authentication failures return 401 `UNAUTHENTICATED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` or `ACCOUNT_NOT_FOUND`; admin-only routes return 403 `FORBIDDEN` to non-admins.

| Method | Endpoint | Access | Success | Relevant refusal codes |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Public | 200 `{status:"ok"}` | — |
| POST | `/api/auth/register` | Public | 201 `{user}` | 400 VALIDATION_ERROR; 409 EMAIL_TAKEN |
| POST | `/api/auth/login` | Public | 200 `{token,user}` | 400 VALIDATION_ERROR; 401 INVALID_CREDENTIALS |
| GET | `/api/events` | User | 200 `{events}` | 401 auth codes |
| GET | `/api/events/search` | User | 200 `{events}` | 400 VALIDATION_ERROR |
| POST | `/api/events` | Admin | 201 `{event}` | 400 VALIDATION_ERROR; 409 EVENT_CODE_TAKEN |
| PUT | `/api/events/:id` | Admin | 200 `{event}` | 400 VALIDATION_ERROR; 404 EVENT_NOT_FOUND; 409 EVENT_CODE_TAKEN |
| DELETE | `/api/events/:id` | Admin | 204 no body | 404 EVENT_NOT_FOUND; 409 EVENT_HAS_BOOKINGS |
| POST | `/api/events/:id/add-seats` | Admin | 200 `{event}` | 400 VALIDATION_ERROR; 404 EVENT_NOT_FOUND |
| POST | `/api/events/:id/book` | User | 201 `{booking}` | 400 VALIDATION_ERROR; 404 EVENT_NOT_FOUND; 409 EVENT_STARTED, SOLD_OUT, NOT_ENOUGH_SEATS |
| GET | `/api/bookings/me` | User | 200 `{bookings}` | 401 auth codes |
| POST | `/api/bookings/:id/cancel` | Owner | 200 `{booking}` | 403 FORBIDDEN; 404 BOOKING_NOT_FOUND; 409 EVENT_STARTED, ALREADY_CANCELLED |

**Bodies:** register `{name,email,password}` (password at least 8 characters); login `{email,password}`; create event `{code,name,venue,category,startsAt,price,seatsAvailable}`; update event accepts a nonempty subset of create fields **except** `seatsAvailable`; add seats `{seats:50}`; book `{tickets:2}`; cancel requires no body.

**Search parameters:** `name`, `venue` (partial text), `category` (CONCERT / CONFERENCE / SPORTS / THEATRE), `from`, `to` (ISO datetimes with offsets), `minPrice`, `maxPrice` (rupees, at most two decimal places). Search ranges are inclusive and only upcoming events appear. `code` is normalized to uppercase. Event prices are accepted in rupees and stored in integer paise. Starts must be strictly in the future for creation and when updating start time.

Errors use `{"error":{"code":"VALIDATION_ERROR","message":"..."}}`. Malformed JSON returns 400 `MALFORMED_JSON`; unexpected server failures return 500 `INTERNAL_ERROR`. All protected endpoints may also return the authentication or authorization errors above.

## Screenshots

Existing application captures are stored in `docs/screenshots/`.

| Dashboard and search | Booking flow |
| --- | --- |
| ![Upcoming dashboard with booking](docs/screenshots/dashboard-booked.png) | ![My Bookings](docs/screenshots/my-bookings.png) |
| ![Search filters](docs/screenshots/dashboard-search.png) | ![Cancellation confirmation](docs/screenshots/my-bookings-confirm.png) |
| ![Search validation](docs/screenshots/dashboard-search-error.png) | ![Mobile login](docs/screenshots/login-mobile.png) |

| Admin management | More UI states |
| --- | --- |
| ![Admin event table](docs/screenshots/admin-events.png) | ![Mobile navigation](docs/screenshots/dashboard-mobile-menu.png) |
| ![Duplicate code refusal](docs/screenshots/admin-duplicate-code.png) | ![Registration validation](docs/screenshots/register-validation.png) |
| ![Delete refused because of bookings](docs/screenshots/admin-delete-refused.png) | |

## Key decisions and known gaps

- SQLite was chosen to keep local evaluation simple. A deployed multi-instance production service should use a server database (for example PostgreSQL) and retest concurrency under that adapter.
- Only future events appear in `GET /api/events`, including the admin table, so admins cannot use the current UI to edit past events.
- Historical booked prices are snapshots, and cancellation returns tickets, but the booking records are retained as CANCELLED.
- Client-stored role controls display only; authorization always happens on the server using the account's current database role.
- Corrupt stored sessions are discarded on reload. Session tokens in localStorage are a deliberate SPA tradeoff; HttpOnly cookies and CSRF considerations would be preferable for some production deployments.
- Some race combinations (including add-seats during booking and event-code changes during updates) lack direct parallel regression coverage.
- A fresh-clone verification and real coverage totals are only confirmed if the linked test report records a successful run. Do not mistake workflow configuration for evidence that it ran.
- Screenshots were already committed before this polish pass; they do not prove the newer edge-case changes.

## TDD and commit history

The intent was test-first red–green–refactor, particularly for the backend. Several later increments visibly have test commits preceding implementation, and tests exercise API, persistence and frontend behavior. **Not every early commit was strict red–green**; that history has not been rewritten or represented as though it was. This final pass adds regression tests before corresponding fixes where missing, but existing working functionality also receives additional characterization tests. AI-assisted commits identify their co-author.

## AI conversation exports

See [prompts/README.md](prompts/README.md) for the raw export inventory and outstanding sessions. Original transcript files must come from the actual saved journals. They must not be rewritten as summaries or fabricated.

## My AI Usage

> **Placeholder — to be completed by the candidate.** Describe the tools used, exact ways they were used, and your personal reflection here.
