# Eventora – Event Ticket Booking System

A full-stack, role-based event-ticket booking application built for the Incubyte TDD kata. Users can register, log in, browse and search upcoming events, book available tickets and cancel eligible bookings. Admins can create, edit and delete events, and add seats.

## Tech stack and rationale

| Layer | Technology | Why |
| --- | --- | --- |
| Deployed API | TypeScript, Cloudflare Workers and D1 | Serverless API with atomic inventory updates |
| Local API | Node.js, TypeScript, Express 5 | Typed, straightforward REST endpoints and small, testable modules |
| Validation | Zod | Runtime input checks and consistent 400 responses |
| Local persistence | Prisma 6, SQLite | Real relational database, migrations and atomic conditional writes; simple local setup |
| Authentication | bcryptjs locally, PBKDF2-SHA256 on Workers, signed JWTs and optional Google sign-in | Password hashes and stateless bearer-token authentication |
| Frontend | React 19, TypeScript, Vite 8 | Fast SPA development, typed API calls and component composition |
| Styling | HTML5, CSS3, Tailwind CSS 4 | Responsive layouts and reusable utility classes |
| Backend tests | Jest, Supertest, test SQLite database | Tests of real HTTP status codes, authorization and persistence |
| Frontend tests | Vitest, React Testing Library, MSW | Behavior-focused component tests without a live API |

## Features

- Registration and login with USER and ADMIN roles; protected routes and server-side role checks.
- Upcoming events dashboard with name, venue, category, date and price filters.
- Book any whole number of tickets up to current availability. Above 100 available seats, enter a quantity directly. Booking and cancellation controls expire when the event starts, even with a confirmation dialog open.
- My Bookings view, newest first, with cancellation confirmation and seat restoration.
- Admin event CRUD, unique event codes, seat additions and friendly API refusal states.
- Responsive navigation, loading, empty and retryable error states, form validation and keyboard dismissal of dialogs.

### Tickets and listing details

In **My Bookings**, filter by Upcoming, Past or Cancelled. Confirmed combines the first two groups. Download PDF checks the signed-in account’s latest booking status before creating a pass locally. The PDF includes the full booking reference and UTC start time. Dashboard dates use the browser’s time zone. Previously saved PDFs remain on the device after cancellation, so check the current booking status before admitting a guest.

Admins can add a plain-text description (up to 2,000 characters) and a public HTTPS poster URL (up to 2,048 characters). Use **Copy image address** on the image itself. Article links usually return HTML. The form previews the image and warns if it cannot load. A warning does not block saving an external URL.

Alternatively, choose **Upload poster** to replace the link with a JPEG, PNG or WebP file up to 5 MiB. The browser converts it to a JPEG up to 60 KB before saving. The image travels with each event listing as a data URL in the existing poster field, so large catalogs should use hosted images to limit response sizes. Choose **Remove poster** and save to restore default artwork.

For external posters, the viewer’s browser contacts the image host directly without a referrer. Use trusted hosts. Missing or unavailable images fall back to the default artwork. The dashboard refreshes inventory every minute while visible and on return. The server checks inventory at purchase time.

## Architecture

The deployed frontend calls the [Cloudflare Worker](backend/worker/index.ts) backed by D1. The following architecture describes the default local Express and Prisma setup.

`backend/src/app.ts` is the composition root: it builds Express and injects a Prisma client and a `Clock` into the event and booking services. Express routes connect **authentication/authorization + Zod validation → controllers → services/rules → Prisma/SQLite**. Controllers shape request and response data; services enforce business rules; middleware handles authentication and translates domain errors to one JSON error format.

The `Clock` abstraction in `backend/src/lib/clock.ts` has a `now(): Date` method. A system implementation is used in production; tests inject a deterministic clock for boundaries such as “event starts now” without relying on wall-clock timing.

**Overbooking prevention:** the booking service executes a transaction containing an `updateMany` with `seatsAvailable >= tickets` and `startsAt > now` in its WHERE clause, decrementing only if the condition matches, followed by booking creation. There is no race-prone separate availability check and decrement. If creation fails, the transaction rolls back. Cancellation likewise conditionally changes only CONFIRMED bookings, returning seats once. Event deletion is conditional on no confirmed bookings. SQLite serializes writers and the configured `connection_limit=1` avoids competing write connections.

The frontend uses React Router, an authentication context with a bearer-token API client, hooks for fetching/mutations, components for forms/dialogs, and shared validation/formatting helpers. A 401 to an authenticated request logs out the client.

## Fresh-clone setup

**Prerequisites:** Git, Node.js 22.19+ or 24, npm, a local terminal, and free local ports 4000 and 5173. Commands below use a POSIX shell (macOS/Linux/Git Bash); on Windows PowerShell, use `Copy-Item` rather than `cp`.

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

After setup, start in the repository root.

```bash
cd backend
npm run build
npm test
npm run test:coverage
npx tsc -p worker
npm run test:d1
npx wrangler deploy --dry-run
cd ../frontend
node --test production-check.mjs
npm run build
npm test
npm run test:coverage
```

The backend's `pretest` script migrates its separate `prisma/test.db`; its coverage command reads `backend/.env.test`, so run `npm test` before `npm run test:coverage` on a new checkout. The frontend uses MSW to stub network responses in tests.

The [assessment workflow](.github/workflows/assessment-check.yml) also builds the frontend in development mode and runs the [Playwright customer journey](e2e/customer-journey.cjs) against a fresh local Express database. Use an isolated checkout for this journey because it writes test data. See the [test report](docs/test-report.md) for recorded results.

### Optional sample events

From `backend/` after migrations, choose the command for the intended database. The remote command writes to production.

```bash
# Local Prisma SQLite
node worker/sample-events.mjs sqlite | npx prisma db execute --stdin --schema prisma/schema.prisma

# Cloudflare D1
npx wrangler d1 execute eventora-db --remote --command "$(node worker/sample-events.mjs d1)"
```

The script inserts 20 fictional events, five per category, scheduled 3–60 days from generation. Search for “Midnight Radio” to compare two concerts. Codes DEMO-01 through DEMO-20 and stable IDs prevent duplicates. Reruns skip existing IDs or codes, preserving dates, edits and inventory. They can recreate deleted samples. Use the admin dashboard to reschedule expired events. The script creates no users or bookings.

## Cloudflare deployment

[Open EVENTORA](https://incubyte-event-ticket-booking-system.manikethanreddychalla20.workers.dev) · [API health](https://eventora-api.manikethanreddychalla20.workers.dev/api/health) · [Test report](docs/test-report.md)

See the [verification report](docs/test-report.md) for the latest live observations. For subsequent releases, preserve the existing Worker JWT secret by omitting `--secrets-file` unless rotating it. Skip initial admin seeding when the admin already exists.

The Cloudflare path serves the existing React build through Workers Static Assets and the API through a separate TypeScript Worker. Express and Prisma remain available for local development. Both APIs use the same validation schemas and booking rules. The Worker uses D1 binding `DB` for `eventora-db`. This migration creates a fresh schema. It does not import Prisma users, bcrypt hashes, events or bookings.

Each sale inserts a booking from a conditional SELECT that checks the event time and inventory and snapshots the price in paise. A trigger debits inventory within that same statement. Cancellation updates only the owner's confirmed booking before the event starts. Its transition trigger credits inventory once. A failed trigger rolls back the statement. Protected requests verify signed JWTs and re-read the account role from D1.

### Release configuration

Production builds read the public API origin and Google client ID from `frontend/.env.production`. The corresponding Worker settings live in `backend/wrangler.json`. Hosting environment variables take precedence. Remove stale build overrides such as a localhost API URL. Run `node --test production-check.mjs` from `frontend/` to verify the defaults. Use `npm run build -- --mode development` for a local API preview. Never put secrets in Vite variables.

For an existing installation, apply Prisma migrations locally or D1 migrations remotely before releasing the API. Migration `0003_listing.sql` adds nullable description and poster URL columns. Preserve the Worker signing secret. Deploy the API from `backend/` with `npx wrangler deploy`, then build and deploy the UI from `frontend/` with `npm run build` and `../backend/node_modules/.bin/wrangler deploy`. Skip initial seeding on upgrades.

### Local Worker verification

Use Node 22.19+ or Node 24. Run from `backend` after `npm ci`. The Miniflare tests create isolated ephemeral databases. Wrangler local commands use a separate persistent database.

```sh
npx tsc -p worker
npm run test:d1
npx wrangler d1 migrations apply eventora-db --local
npx wrangler deploy --dry-run
```

For interactive testing, put a random `JWT_SECRET` of at least 32 characters and `CORS_ORIGIN=http://localhost:5173` in ignored `backend/.dev.vars`. Use `http://localhost:4173` for Vite preview. Run `npx wrangler dev --port 4000` with Express stopped. The existing frontend development URL works unchanged. To seed locally, use the seed commands below with `--local` and separate development credentials.

### Optional Google Sign-In for customers

This integration uses Google Identity Services with the Cloudflare Worker. The local Express API continues to support email and password. With no Google client configured, the UI skips the Google script and the Worker rejects Google login.

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure branding and audience. For an external app in testing, add the intended test accounts.
2. Create a **Web application** OAuth client. Set the authorized JavaScript origin to `https://incubyte-event-ticket-booking-system.manikethanreddychalla20.workers.dev`. Add `http://localhost:5173` for Vite development if needed. The popup callback requires no redirect URI or client secret.
3. Apply D1 migration `0002_google.sql` before enabling sign-in. Set `GOOGLE_CLIENT_ID` in the Worker and `VITE_GOOGLE_CLIENT_ID` at frontend build time to the same public client ID. For local testing use `backend/.dev.vars`, `frontend/.env` and Wrangler on port 4000. For a different Google client, override the checked-in values by adding `--var "GOOGLE_CLIENT_ID:$GOOGLE_CLIENT_ID"` alongside the CORS variable on each Worker deploy and prefix the UI build with `VITE_GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID"`.
4. Try both auth pages. A new verified Google identity gets a customer account. Matching password accounts must enter their existing password and choose **Link Google account**. This keeps their user ID, bookings and password login. Admins must use email and password. Google-only accounts have no usable password.

The Worker validates the signature with Google's public keys and checks the issuer, client, expiration, subject and verified email. Returning users are matched by Google subject. Only the EVENTORA session is stored in local storage. The automated tests use generated signing keys and a simulated Google SDK. A live Google account is needed to verify the popup and consent flow.

### Release to the Workers free tier

Confirm the account, workers.dev subdomain and target database first. Supply `CLOUDFLARE_ACCOUNT_ID` and a scoped `CLOUDFLARE_API_TOKEN` via the secure environment. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` (12+ characters) for seeding. Set `UI_ORIGIN` and `API_ORIGIN` to the full HTTPS origins without trailing slashes. Default service names are `incubyte-event-ticket-booking-system` and `eventora-api`. Use a secret manager for a stable, random `JWT_SECRET` of at least 32 characters. Rotation invalidates sessions. JWTs default to one hour, configurable with `JWT_EXPIRES_IN`. The frontend build takes the API origin and optional public Google client ID. Keep credentials and signing secrets on the server.

Run from the repository root after installing both projects. Review pending migrations before applying. Seed before exposing public registration. The seed preserves an existing admin and rejects collisions with customer emails. It does not reset a password.

```bash
set -eu
: "${UI_ORIGIN:?}" "${API_ORIGIN:?}" "${ADMIN_EMAIL:?}" "${ADMIN_PASSWORD:?}" "${JWT_SECRET:?}"
umask 077
private=$(mktemp -d)
trap 'rm -f "$private/seed.sql" "$private/secrets.json"; rmdir "$private"' EXIT
cd backend
npx wrangler whoami
npx wrangler d1 migrations list eventora-db --remote
node worker/seed.mjs > "$private/seed.sql"
node -e 'console.log(JSON.stringify({JWT_SECRET:process.env.JWT_SECRET}))' > "$private/secrets.json"
npx wrangler d1 migrations apply eventora-db --remote
npx wrangler d1 execute eventora-db --remote --file="$private/seed.sql"
npx wrangler deploy --var "CORS_ORIGIN:$UI_ORIGIN" ${GOOGLE_CLIENT_ID:+--var "GOOGLE_CLIENT_ID:$GOOGLE_CLIENT_ID"} --secrets-file "$private/secrets.json"
curl -fsS "$API_ORIGIN/api/health"
cd ../frontend
if [ -n "${GOOGLE_CLIENT_ID:-}" ]; then export VITE_GOOGLE_CLIENT_ID="$GOOGLE_CLIENT_ID"; fi
VITE_API_URL="$API_ORIGIN" npm run build
../backend/node_modules/.bin/wrangler deploy
curl -fsS "$UI_ORIGIN/register" > /dev/null
```

Verify preflight from the allowed origin, login, search, booking, inventory, cancellation and logout on the published URLs. Monitor free-tier CPU and D1 usage, especially password hashing. The Worker uses salted Web Crypto PBKDF2-SHA256 with 100,000 iterations. Local checks cannot establish production CPU consumption. No paid services are required by this configuration.

## API reference

All paths are relative to the backend origin (default `http://localhost:4000`). Protected routes use `Authorization: Bearer <JWT>`. Responses are JSON except successful deletion (empty 204). Invalid bodies and queries return 400 `VALIDATION_ERROR`. Authentication failures return 401 `UNAUTHENTICATED`, `INVALID_TOKEN`, `TOKEN_EXPIRED` or `ACCOUNT_NOT_FOUND`; admin-only routes return 403 `FORBIDDEN` to non-admins.

| Method | Endpoint | Access | Success | Relevant refusal codes |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Public | 200 `{status:"ok"}` | — |
| POST | `/api/auth/register` | Public | 201 `{user}` | 400 VALIDATION_ERROR; 409 EMAIL_TAKEN |
| POST | `/api/auth/google` | Public, Worker only | 200 `{token,user}` | Requires Google credential and password for initial linking to a password account. Returns 503 if disabled. |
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

**Bodies:** register `{name,email,password}` (password at least 8 characters); login `{email,password}`; create event `{code,name,venue,category,startsAt,price,seatsAvailable}`; create and update also accept optional `description` and `posterUrl` (null clears either field); update event accepts a nonempty subset of create fields **except** `seatsAvailable`; add seats `{seats:50}`; book `{tickets:2}`; cancel requires no body.

**Search parameters:** `name`, `venue` (partial text), `category` (CONCERT / CONFERENCE / SPORTS / THEATRE), `from`, `to` (ISO datetimes with offsets), `minPrice`, `maxPrice` (rupees, at most two decimal places). Search ranges are inclusive and only upcoming events appear. `code` is normalized to uppercase. Event prices are accepted in rupees and stored in integer paise. Starts must be strictly in the future for creation and when updating start time.

Errors use `{"error":{"code":"VALIDATION_ERROR","message":"..."}}`. Malformed JSON returns 400 `MALFORMED_JSON`; unexpected server failures return 500 `INTERNAL_ERROR`. All protected endpoints may also return the authentication or authorization errors above.

## Screenshots

The dashboard, booking and admin views use local sample data. The public login and registration captures show password and Google sign-in options.

![Featured event and upcoming events](docs/screenshots/discovery.png)

[Mobile dashboard](docs/screenshots/discovery-mobile.png)

The unfiltered dashboard rotates through upcoming listings every eight seconds. Pause rotation or use the arrows to browse. Reduced-motion preferences disable automatic rotation by default. **Book tickets** focuses the selected event’s quantity field.

The 20 sample event IDs use original AI-generated WebP illustrations stored in `frontend/public/posters`. If no image is available or a poster fails to load, the app generates an inline SVG based on the event ID and category. The screenshots above include one additional local event to demonstrate the fallback.

### Booking and admin screens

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

- SQLite was chosen to keep local evaluation simple. The Cloudflare Worker uses D1 with separate integration and concurrency tests.
- Only future events appear in `GET /api/events`, including the admin table, so admins cannot use the current UI to edit past events.
- Historical booked prices are snapshots, and cancellation returns tickets, but the booking records are retained as CANCELLED.
- Client-stored role controls display only; authorization always happens on the server using the account's current database role.
- Corrupt stored sessions are discarded on reload. Session tokens in localStorage are a deliberate SPA tradeoff; HttpOnly cookies and CSRF considerations would be preferable for some production deployments.
- Some race combinations (including add-seats during booking and event-code changes during updates) lack direct parallel regression coverage.

## TDD and commit history

The intent was test-first red–green–refactor, particularly for the backend. Several later increments visibly have test commits preceding implementation, and tests exercise API, persistence and frontend behavior. **Not every early commit was strict red–green**; that history has not been rewritten or represented as though it was. This final pass adds regression tests before corresponding fixes where missing, but existing working functionality also receives additional characterization tests. AI-assisted commits identify their co-author.

## AI conversation exports

Sign in to your ChatGPT account before opening these shared conversations.

- [Open the ChatGPT conversation](https://chatgpt.com/share/6b1e4b45-3118-83ee-9d80-f9686c080ad1)
- [Open the shared Codex conversation](https://chatgpt.com/s/cx_6b1e620b41f08191a38311ab53e64d8c)

The [conversation inventory](prompts/README.md) lists six Hark journals and the shared conversations. Codex is linked separately from the journals. No raw Codex export is included.

## My AI Usage

During the development of **Eventora – Event Ticket Booking System**, I used AI tools as collaborative development assistants to improve productivity, code quality, testing, debugging, and deployment while following Test-Driven Development (TDD) principles.

### AI Tools Used

| AI Tool | Purpose |
| --- | --- |
| Hark Pro | AI pair programming, project planning, feature implementation, test-driven development, and debugging. |
| ChatGPT | Requirement analysis, architectural guidance, UI design suggestions, troubleshooting, documentation, and deployment planning. |
| OpenAI Codex | Repository analysis, code implementation, automated testing, debugging, and Cloudflare deployment assistance. |

### How I Used AI

**Hark Pro**

- Assisted in breaking down the assessment requirements into manageable development tasks.
- Supported backend and frontend implementation using the Red-Green-Refactor approach.
- Assisted in writing unit and integration tests, identifying edge cases, and resolving implementation issues.
- Helped maintain structured development workflows and meaningful Git commits.

**ChatGPT**

- Helped interpret the assessment requirements and evaluate architectural decisions.
- Provided guidance on REST API design, authentication, database management, and booking consistency.
- Assisted in developing Eventora's branding and professional UI design direction.
- Helped evaluate deployment platforms and understand Cloudflare Workers, Pages, and D1.
- Provided troubleshooting guidance and documentation improvements.

**OpenAI Codex**

- Assisted in inspecting the existing repository and identifying implementation and deployment blockers.
- Supported debugging, code improvements, and automated test execution.
- Helped resolve Cloudflare deployment challenges and maintain compatibility with the existing application.
- Assisted in extending the application while preserving its core requirements and existing development history.

### Test-Driven Development

AI assistance was used to support the TDD workflow rather than replace it. The development process emphasized writing tests before implementing functionality, validating expected behavior, and refactoring while maintaining passing tests.

Particular attention was given to authentication, authorization, input validation, ticket availability, booking consistency, cancellation rules, and database persistence.

### Reflection on AI Usage

Using AI significantly improved my development workflow by helping me understand unfamiliar technologies, identify edge cases, troubleshoot errors, and explore alternative solutions.

One of the most valuable learning experiences was understanding that AI-generated solutions are not always immediately correct or compatible with an existing system. Deployment and database integration required careful investigation, testing, and iterative improvements.

AI also helped me understand the importance of maintaining test coverage, preserving business rules, protecting credentials, and separating experimental changes from stable implementations.

Throughout the project, I remained responsible for the technical decisions, assessment compliance, and final submission. AI was used as a collaborative assistant rather than a substitute for understanding the application.

This experience strengthened my understanding of full-stack development, Test-Driven Development, cloud deployment, debugging, and responsible AI-assisted software engineering.

### Transparency and AI Co-authorship

AI-assisted contributions are documented through Git commit messages and co-author attribution. The [`prompts/` directory](prompts/README.md) contains the original Hark conversation exports and a shared ChatGPT conversation link. Original Codex session exports are still pending.

The use of AI throughout this project was intended to enhance learning, improve development efficiency, and support the creation of a maintainable, tested, and functional application.
