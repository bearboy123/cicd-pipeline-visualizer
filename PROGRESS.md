# Progress

Update this file after EVERY task. Format: `- [x] P1-T1 short note (model used, date)`

See IMPLEMENTATION_PLAN.md for the task list.

## Done
- [x] P1-T1 Next.js 15 skeleton: health route, home page, 2 passing tests; build/lint/test green (strong model, 2026-10-28)
- [x] P1-T2 Dockerfile, docker-compose.yml, .dockerignore written; `docker compose config` NOT run (Docker not installed on this machine) (2026-10-28)
- [x] P1-T3 mock-data UI: RunList, PipelineGraph, Dashboard, api-client, dev scripts; 4 tests + lint green (Haiku, 2026-10-28)
- [x] P2-T1 GitHub client: getRuns/getJobs, GitHubError with status and retryAfter; success/404/403 tests (Haiku, 2026-10-29)
- [x] P2-T2 Graph builder: buildGraph + Zod schemas; 4 table-driven cases + 1 test; tests and lint green (Haiku, 2026-10-29)
- [x] P2-T3 Route Handlers: validated repository/run params, runs and graph endpoints; 18 tests, lint, production build green (Haiku, 2026-10-29)
- [x] P2-T4 Cache and rate limits: configurable TTL cache, cached both API routes, mapped GitHub 403/429 to 503 with Retry-After; 26 tests, lint and build green (Haiku, 2026-10-29)
- [x] P3-T1 API client: Zod-validated live responses, GitHub run normalization, server error messages, mock mode preserved; 31 tests, lint and build green (Haiku, 2026-10-29)
- [x] P3-T2 RunList: repository input/load, status badges, relative timestamps, selected-run and load callbacks; 34 tests, lint and build green (Haiku, 2026-10-29)
- [x] P3-T3 PipelineGraph: Dagre layout, memoized status-class node, five-node/status-class test; 35 tests, lint and build green (Haiku, 2026-10-30)
- [x] P3-T4 useInterval and auto refresh: callback-safe interval hook, cleanup/null-delay tests, five-second polling only for queued/in-progress runs; 40 tests, lint and build green (Haiku, 2026-10-30)
- [x] P4-T1 Bookings persistence: exclusion-constrained PostgreSQL migration, pooled connection, injectable repository, Testcontainers integration test, Compose migration mount; unit tests/lint/build green; integration not run (Docker unavailable) (Haiku, 2026-10-30)
- [x] P4-T2 Booking service: injected repository, `[)` overlap checks, invalid-range results, concurrent exclusion-violation handling; 52 tests, lint and build green (Haiku, 2026-10-31)
- [x] P4-T3 Booking routes: validated POST/GET collection and DELETE by id; 61 tests, lint and production build green (Haiku, 2026-10-31)
- [x] P4-T4 BookingPanel: booking form/list, server conflict message, Dashboard integration, mock fixture and overlap behavior; 64 tests, lint and build green (Haiku, 2026-10-31)
- [x] P5-T1 Performance numbers: 2,000-job graph generator and Vitest benchmarks; graph build 0.624 ms mean, Dagre/React Flow render 4.958 s (single sample); performance docs include deep-chain limitation; 64 tests, lint and build green (Haiku, 2026-10-31)
- [x] P5-T2 Leak test: Playwright Chromium with exposed GC, graph close control, 200 open/close cycles under 20 MB heap-growth limit; E2E passed, 65 unit tests, lint green (Haiku, 2026-10-31)
- [x] P5-T3 E2E: booking flow spec (select run, graph, book, conflict), `.github/workflows/e2e.yml`; `start` now runs the standalone server with static assets copied in `postbuild`; Playwright pinned to UTC; 2/2 E2E, 65 unit tests, lint green (Haiku, 2026-11-01)
- [x] P6-T1 README polish: dashboard screenshot, architecture SVG, badges, local and Docker Desktop quick start; Compose no longer needs `.env.local`, ports bound to localhost and overridable (2026-11-01)
- [x] P6-T2 Final review: fixed live `needs` edges from workflow YAML, booking 503 on DB outage, realistic ADR-6 performance target; 72 tests, lint, build green. Docker checks pending on a Docker Desktop machine (2026-11-01)

## Current
Done (Docker, Testcontainers, and Playwright verified 2026-12-25 in Ubuntu WSL2)

## Blockers
(none)

## WSL2 verification (2026-12-25)
- Passed in Ubuntu WSL2 (Node v20.20.2): `npm ci`, `npm test` (72 passed, 16 files), `npm run lint` (`tsc --noEmit && eslint .`), `npm run build`.
- Blocked: Docker Compose config/up/ps/bookings, `npm run test:int`, and Playwright e2e (Docker Desktop stopped / not integrated with WSL2).
- Gate B notes: `npm audit --omit=dev` reported 4 vulnerabilities (2 moderate: `next`, `semver`; 2 high: `postcss`, `zod`); existing local `.git` baseline commit `e66a1ee` uses a personal Gmail author email.

## Docker verification (2026-12-25)
- Passed: `docker compose config` (`CONFIG_OK`), `DOCKER_BUILDKIT=0 docker compose up --build -d` (`postgres:16` healthy, `app` running), `GET http://localhost:3000` (`<title>CI/CD Pipeline Visualizer</title>`), `GET /api/bookings?resource=vehicle-1` (`[]`, HTTP 200), `docker compose down`, `npm run test:int` (**3 passed (3)** via PostgreSQL Testcontainers).
- Gate B: `gitleaks git` = **no leaks found** (1 commit, 422 KB).
- Blocked: default BuildKit (`x509` proxy cert on `auth.docker.io`); Playwright Chromium download (`CERT_SIGNATURE_FAILURE` on `cdn.playwright.dev` — needs `sudo`/CA update or Playwright browser already present).

## Playwright E2E (2026-12-25)
- Passed: `npm run e2e` (**2 passed** in 39.0s: `flow.spec.ts` 376ms, `leak.spec.ts` 17.0s under 20 MB heap growth).
- `npm audit fix` (non-breaking): Next.js `15.5.31`; unit/lint/build re-verified. Remaining `--omit=dev` items (`postcss` via `next@16.5.3`, `zod@4.6.7`) are breaking major upgrades.
