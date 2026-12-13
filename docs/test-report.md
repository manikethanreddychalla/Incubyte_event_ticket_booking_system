# Admin poster upload verification, 13 December 2026

After test commit `a1c306a`, D1 rejected a valid JPEG and Playwright timed out waiting for the missing article link warning. After implementation, local checks passed on the poster branch.

| Check | Passed |
| --- | ---: |
| Express / Jest | 136/136 |
| React / Vitest | 99/99 |
| Worker and seeds, including parent tests | 17/17 |
| Production configuration | 2/2 |
| Playwright customer journey | 1/1 |

The mobile editor displayed a warning for a simulated HTML article, previewed a WebP upload as JPEG and saved the preview bytes to isolated SQLite. The journey used local ports 4097 and 4197. The Worker tests used isolated D1. Both builds and Worker type checking passed. Coverage below belongs to the earlier run.

# Ticket and inventory update, 13 December 2026

Local verification through `80d091a` used a migrated SQLite database for Express, isolated Miniflare for D1 and Chromium for the browser journey. The two Node release checks run separately from Vitest.

| Suite | Passed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Express / Jest | 136/136 | 99.15% | 94.16% | 100% | 99.37% |
| React / Vitest | 99/99 | 89.80% | 87.45% | 93.57% | 91.12% |
| Worker and seeds | 16/16 including two parent tests | — | — | — | — |
| Production configuration | 2/2 | — | — | — | — |
| Playwright journey | 1/1 | — | — | — | — |

The journey downloaded a ticket, verified the PDF file signature, cancelled the booking, checked restored inventory and saved a description and poster from a 390 × 730 admin viewport. A separate sample PDF was rendered for visual inspection. Vitest coverage excludes browser execution, so the PDF generator shows zero lines hit in the unit report.

Regression tests at `bc72279`, `91218a6`, `2e39664` and `75dfad8` failed before their corresponding fixes. API and UI builds, Worker type checking and the Wrangler dry run passed. These automated checks use isolated data.

[Fresh checkout at 80d091a](https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system/actions/runs/49081464031) passed. Cloudflare applied D1 migration `0003_listing.sql`. The database retained 20 events and one booking. API health, allowed-origin preflight, rejection of unauthenticated event reads, both Google buttons and byte comparisons of the deployed CSS and both JS assets passed. Authenticated booking, admin edits and PDF download were exercised locally only.

- API version `b2649f6b-f1b8-4913-9801-ff10a7c2e8e0`
- UI version `80f57952-aa17-4f4d-9de3-8d4154eee789`

---

# Event discovery verification, 13 December 2026

The new dashboard tests failed first at `98cfd30` and `e7d8c2d`. All eight passed with the implementation in `69a12dc`. Local Vitest ran 92/92 tests with 96.02% statement, 89.64% branch, 94.71% function and 97.48% line coverage. The frontend production build and one Express/SQLite Playwright customer journey passed.

A local Chromium session with 20 seeded events and one additional event verified that document width matched the viewport at 320, 390 and 1440 pixels. See the [desktop capture](screenshots/discovery.png) for sample photography and automatic artwork side by side. No production release was made for this change.

# Assessment verification, 12 December 2026

The [fresh checkout run at 06b8ecf](https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system/actions/runs/49021556870) passed, including the Express browser journey. Local builds and Worker type checking passed. Local coverage runs produced these results.

| Suite | Passed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Express / Jest | 135/135 | 99.42% | 94.59% | 100% | 99.36% |
| React / Vitest | 84/84 | 96.44% | 88.96% | 95.85% | 97.79% |
| Worker / local D1 | 13/13 including two parent tests | — | — | — | — |
| Playwright customer journey | 1/1 | — | — | — | — |

D1 ran 11 subtests covering concurrent inventory changes, authorization, rollback, event start and Google authentication with test keys. Worker coverage was not measured. The local browser journey checked registration, login, authorization, search, booking, persisted inventory, cancellation, logout and mobile width. A separate local screenshot session confirmed a 12-ticket booking.

## Regression evidence

- Two quantity tests failed at `eb9f0fe`. All 11 EventCard tests passed after `0149ad0` removed the ten-ticket cap and added direct entry for large inventories.
- Three open-page expiry tests failed at `563badf`. After `71eb2ac`, all 24 focused tests passed. Booking and cancellation dialogs close at event start. The API still checks eligibility independently.

## Live check

The [API health endpoint](https://eventora-api.manikethanreddychalla20.workers.dev/api/health) returned OK. The [public UI](https://incubyte-event-ticket-booking-system.manikethanreddychalla20.workers.dev) served `index-B7FM04zt.js` on login and registration. Neither displayed the Google button. The recorded Google build used `index-DFKMHkkX.js`. Check the active Cloudflare deployment and client IDs before testing real Google consent. The branch changes have not been deployed.

---

# Earlier Cloudflare migration verification

On 2026-12-12 UTC, branch `cloudflare-deployment` started from `10d9317`. The [initial CI run](https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system/actions/runs/48999157627) failed in the backend step. The missing Wrangler configuration was independently reproduced locally before adding the binding.

## Local results

The application code through `a52ff52` and additional D1 tests at `2650364` were exercised with Node 24.22.3, Wrangler 4.173.1 and local D1. Jest and Vitest coverage apply to their respective source trees. The Worker is tested separately with Miniflare and has no measured coverage percentage.

| Suite | Passed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Express/Prisma and binding contract (Jest) | 135/135 | 99.42% | 94.59% | 100% | 99.36% |
| React (Vitest) | 73/73 | 96.65% | 89.70% | 95.92% | 97.69% |
| Worker/D1 (node:test) | 8/8 including parent | — | — | — | — |

- The Worker suite includes seven subtests under one parent. Eight simultaneous requests for the last two seats yielded one 201 and seven 409 responses. Eight owner cancellations yielded one 200 and seven 409 responses. A different user received 403. Inventory went from two to zero to two.
- A forced trigger failure left inventory and booking history unchanged. Started events rejected both operations. Tests also covered CORS, auth, role changes, account deletion, admin CRUD, filtering, validation, repeated seed and seed collision.
- Playwright 1.51.1 with system Chromium 156 reproduced the detached confirmation button on Express. After rebuilding, the unchanged customer journey passed once against Express/SQLite and once against Wrangler/local D1. Each checked registration, login, permissions, filtered search, two tickets, the confirmation dialog, persisted inventory (5 → 3 → 5), cancellation, logout and mobile login width.
- Express and React builds, Worker type checking, local Wrangler migration, local admin seeding and both deployment dry runs passed. See the separate production verification below.

## Live Cloudflare verification

On 2026-12-12 UTC, the application at `c779c6b` passed a live Chromium journey against remote D1 after migration `0001_schema.sql` and admin setup.

- [Frontend](https://incubyte-event-ticket-booking-system.manikethanreddychalla20.workers.dev) version `45f38631-ce4b-4e57-b14a-6e94ffc27cd4`
- [API](https://eventora-api.manikethanreddychalla20.workers.dev/api/health) version `02051556-76f0-462d-84d6-62ea996c5f4f`
- Health returned 200. Preflight returned 204 with the deployed UI origin.
- A temporary copy of the Playwright journey used production URLs, random test credentials and the Cloud environment proxy. Initial runs encountered proxy connectivity, certificate trust and a mixed-case test code that the API normalized to uppercase. With the environment CA trusted in the isolated test profile and a numeric suffix as in the original journey, all assertions passed. These included registration, login, authorization, search, confirmation, persisted seat counts (5 → 3 → 5), cancellation, logout and mobile login width.
- Temporary accounts, events and bookings were cleaned up. One permanent admin remained. The live test used a temporary admin and did not use the owner's password. Concurrency tests ran locally. Sustained free-tier CPU usage was not measured.

## Test-first history

| Contract or regression | Implementation |
| --- | --- |
| `0b2859f` D1 binding | `ba29978` |
| `c87ead1` delayed search removes review | `56e3333` |
| `a65ddec` Worker API and races | `a52ff52` |

The Worker suite initially failed at the missing entry point. The green commit also adapted its runtime setup for Miniflare 5. The additional rollback, time and account checks in `2650364` characterize existing behavior.

## Fresh-clone CI

[GitHub Actions run 49001824403](https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system/actions/runs/49001824403) passed on `2650364c8faa28f7c0701592638d2cd703b4faf2` using Ubuntu 24.04 and Node 22. This included the Worker checks and Express-backed Playwright journey. The Wrangler-backed browser run was performed locally.

---

# Test report — verified fresh-clone run

**Execution date:** 2026-12-11 UTC (2026-12-12 IST)  
**Platform:** GitHub Actions, ubuntu-latest, Node.js 22  
**Branch:** `final-assessment-polish`  
**Verified commit:** `6faaa1cff1cdc75b03a6c7b5a61c570815400601`  
**Result:** PASS, both suites and both builds.  
**Evidence:** [GitHub Actions run 48867739981](https://github.com/manikethanreddychalla/Incubyte_event_ticket_booking_system/actions/runs/48867739981) (job logs and downloadable `assessment-test-logs` artifact).

## Fresh-clone verification

The workflow clones the repository into `/tmp/assessment-fresh/project`, checks out the exact triggering commit, uses Node.js 22, copies `.env.example` files, replaces development-only admin and JWT test values, runs `npm ci` in each project, applies backend migrations, runs the admin seed **twice**, builds backend and frontend, starts and health-checks the backend API, starts and HTTP-checks the Vite preview, and runs both suites with coverage. All workflow steps completed successfully.

**README discrepancies:** the previous instructions suggested running `npm run test:coverage` immediately on a fresh clone. That command does not run the backend `pretest` migration, so the first CI attempt failed because the test database tables were missing. The README now instructs running `npm test` before `npm run test:coverage`. The verification workflow was corrected accordingly.

**Reporting correction:** the initial CI workflow used `npm run test:coverage | tee ...` without `pipefail`, so its job incorrectly appeared successful despite 105 backend test failures. The workflow now sets `pipefail`; the initial failure is retained as historical evidence, not counted as a green run. The final verified run above passes with exit-code checking.

## Test-suite results

| Suite | Test files/suites | Tests | Statement coverage | Branch coverage | Function coverage | Line coverage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Backend Jest + Supertest | 20 passed | 134 passed | 99.42% | 94.59% | 100% | 99.36% |
| Frontend Vitest + RTL/MSW | 12 passed | 67 passed | 97.23% | 89.63% | 97.17% | 98.06% |
| **Total** | **32 passed** | **201 passed** | — | — | — | — |

The backend includes auth, validation/error handling, events, bookings and concurrency tests. The frontend tests cover dashboard search, forms, bookings/cancellation, administration, dialogs, authentication/session recovery and role-based routing.

## Exact summary output

```text
Test Suites: 20 passed, 20 total
Tests:       134 passed, 134 total

Test Files  12 passed (12)
Tests       67 passed (67)
```

## Backend coverage output

```text
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------------|---------|----------|---------|---------|-------------------
All files                |   99.42 |    94.59 |     100 |   99.36 |
 src                     |     100 |      100 |     100 |     100 |
  app.ts                 |     100 |      100 |     100 |     100 |
 src/config              |     100 |    66.66 |     100 |     100 |
  env.ts                 |     100 |    66.66 |     100 |     100 | 17-21
 src/lib                 |     100 |      100 |     100 |     100 |
  clock.ts               |     100 |      100 |     100 |     100 |
  errors.ts              |     100 |      100 |     100 |     100 |
  prisma.ts              |     100 |      100 |     100 |     100 |
  prismaErrors.ts        |     100 |      100 |     100 |     100 |
  tokens.ts              |     100 |      100 |     100 |     100 |
 src/middleware          |     100 |       96 |     100 |     100 |
  authenticate.ts        |     100 |      100 |     100 |     100 |
  errorHandler.ts        |     100 |      100 |     100 |     100 |
  requireAdmin.ts        |     100 |      100 |     100 |     100 |
  validate.ts            |     100 |     87.5 |     100 |     100 | 13
 src/modules/auth        |   98.11 |       90 |     100 |      98 |
  auth.controller.ts     |     100 |      100 |     100 |     100 |
  auth.routes.ts         |     100 |      100 |     100 |     100 |
  auth.schemas.ts        |     100 |      100 |     100 |     100 |
  auth.service.ts        |   96.55 |       90 |     100 |   96.15 | 36
  seedAdmin.ts           |     100 |      100 |     100 |     100 |
 src/modules/bookings    |     100 |      100 |     100 |     100 |
  bookings.controller.ts |     100 |      100 |     100 |     100 |
  bookings.mapper.ts     |     100 |      100 |     100 |     100 |
  bookings.routes.ts     |     100 |      100 |     100 |     100 |
  bookings.rules.ts      |     100 |      100 |     100 |     100 |
  bookings.schemas.ts    |     100 |      100 |     100 |     100 |
  bookings.service.ts    |     100 |      100 |     100 |     100 |
 src/modules/events      |   98.85 |    95.12 |     100 |    98.7 |
  events.controller.ts   |     100 |      100 |     100 |     100 |
  events.mapper.ts       |     100 |      100 |     100 |     100 |
  events.routes.ts       |     100 |      100 |     100 |     100 |
  events.schemas.ts      |     100 |      100 |     100 |     100 |
  events.service.ts      |   97.77 |    94.28 |     100 |   97.36 | 23
-------------------------|---------|----------|---------|---------|-------------------
```

## Frontend coverage output

```text
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.23 |    89.63 |   97.17 |   98.06 |
 src               |     100 |      100 |     100 |     100 |
  App.tsx          |     100 |      100 |     100 |     100 |
 src/api           |   95.65 |    88.88 |   88.88 |     100 |
  client.ts        |   95.65 |    88.88 |   88.88 |     100 | 24
 src/auth          |   97.82 |    96.15 |     100 |     100 |
  AuthContext.tsx  |   96.15 |    83.33 |     100 |     100 | 62
  session.ts       |     100 |      100 |     100 |     100 |
 src/components    |   96.57 |    91.66 |   98.21 |   96.87 |
  ...atsDialog.tsx |     100 |    83.33 |     100 |     100 | 35
  ...entsTable.tsx |     100 |      100 |     100 |     100 |
  AppLayout.tsx    |     100 |      100 |     100 |     100 |
  AuthCard.tsx     |     100 |      100 |     100 |     100 |
  BookingRow.tsx   |   96.55 |    84.61 |     100 |   96.55 | 46
  ...irmDialog.tsx |     100 |      100 |     100 |     100 |
  Dialog.tsx       |     100 |      100 |     100 |     100 |
  EventCard.tsx    |     100 |    94.44 |     100 |     100 | 36
  ...ormDialog.tsx |   88.23 |    82.35 |     100 |      90 | 49-50,62
  Notice.tsx       |     100 |      100 |     100 |     100 |
  ...chFilters.tsx |    87.5 |      100 |   83.33 |   85.71 | 20
  SelectField.tsx  |     100 |      100 |     100 |     100 |
  StatusBadge.tsx  |     100 |      100 |     100 |     100 |
  TextField.tsx    |     100 |      100 |     100 |     100 |
 src/hooks         |    97.1 |    66.66 |   97.22 |     100 |
  ...dminEvents.ts |     100 |      100 |     100 |     100 |
  ...ookTickets.ts |     100 |      100 |     100 |     100 |
  ...celBooking.ts |     100 |      100 |     100 |     100 |
  ...uncedValue.ts |     100 |      100 |     100 |     100 |
  useMyBookings.ts |     100 |       50 |     100 |     100 | 24-33
  ...mingEvents.ts |   93.75 |    70.58 |   93.33 |     100 | 24-49
 src/lib           |   97.27 |    90.14 |     100 |   97.46 |
  booking.ts       |   92.85 |    69.23 |     100 |    90.9 | 30
  categories.ts    |     100 |      100 |     100 |     100 |
  dates.ts         |     100 |    66.66 |     100 |     100 | 6
  eventForm.ts     |     100 |      100 |     100 |     100 |
  fieldErrors.ts   |      90 |     87.5 |     100 |   88.88 | 16
  format.ts        |     100 |      100 |     100 |     100 |
  search.ts        |     100 |      100 |     100 |     100 |
  validation.ts    |   93.33 |       90 |     100 |     100 | 17
 src/pages         |   97.91 |    90.14 |   93.75 |   97.77 |
  AdminPage.tsx    |   94.11 |    84.61 |   85.71 |   93.93 | 90,103
  ...boardPage.tsx |     100 |    95.23 |     100 |     100 | 23
  LoginPage.tsx    |     100 |     87.5 |     100 |     100 | 32
  ...kingsPage.tsx |     100 |      100 |     100 |     100 |
  RegisterPage.tsx |     100 |    83.33 |     100 |     100 | 38
 src/routes        |     100 |      100 |     100 |     100 |
  guards.tsx       |     100 |      100 |     100 |     100 |
 src/test          |     100 |      100 |     100 |     100 |
  fixtures.ts      |     100 |      100 |     100 |     100 |
  renderApp.tsx    |     100 |      100 |     100 |     100 |
  server.ts        |     100 |      100 |     100 |     100 |
-------------------|---------|----------|---------|---------|-------------------
```

## Verification limits

- This is a fresh-clone CI validation of migrations, repeat-safe seeding, builds, server HTTP smoke checks and automated suites; it is **not** a new manual browser walkthrough.
- Already-committed screenshots remain illustrative of the previously recorded browser session; no new screenshots were generated by CI.
- The original, unedited AI journals are not in `prompts/` yet; their export is an independent deliverable and not a test-suite claim.
