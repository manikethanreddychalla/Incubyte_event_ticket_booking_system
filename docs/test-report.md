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
