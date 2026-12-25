# Implementation Plan: CI/CD Pipeline Visualizer (Next.js)

Layout: a single Next.js 15 App Router project at the repo root.
- `src/app/` pages and layouts; `src/app/api/**/route.ts` API Route Handlers
- `src/lib/` server-side logic (GitHub client, graph builder, cache, bookings) as plain, testable TypeScript
- `src/components/` React components (`'use client'` only where interactivity is needed)
- `src/mocks/` fixtures; `migrations/` SQL; `e2e/` Playwright

Task format: id, model, files, done-when. Prompts for each task are in `prompts/tasks.md`.

## Demo checkpoints
| After | Run | You should see |
|-------|-----|----------------|
| Phase 1 | `scripts/dev.ps1` -> http://localhost:3000 | Run list and a pipeline graph from mock data |
| Phase 2 | `npm run dev` + `curl localhost:3000/api/repos/<o>/<r>/runs` | Real GitHub runs as JSON |
| Phase 3 | `npm run dev` with `NEXT_PUBLIC_USE_MOCKS=false` | Real runs and live-refreshing graph in the UI |
| Phase 4 | `scripts/up.ps1` | Booking panel; overlapping booking rejected |
| Phase 5 | `npm run e2e` | Green Playwright run, performance numbers in docs |

## Phase 1: Skeleton
- P1-T1 [HIGH-MODEL] Next.js project: `package.json`, `tsconfig.json`, `next.config.ts` (standalone output), ESLint, Vitest config + setup, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/api/health/route.ts`, one page test and one route test. Done when `scripts/build` and `scripts/test` pass.
- P1-T2 [FLASH] `Dockerfile` (multi-stage, standalone) and `docker-compose.yml` with `postgres` and `app`. Done when `docker compose config` is valid.
- P1-T3 [FLASH] Walking-skeleton UI on mock data: fixtures, mock-switching data layer, RunList and a basic React Flow graph, `scripts/dev.ps1|sh`. Done when the UI is clickable in the browser.

## Phase 2: Server, GitHub data
- P2-T1 [FLASH] `src/lib/github/client.ts`: fetch workflow runs and jobs. Unit test with mocked fetch.
- P2-T2 [FLASH] `src/lib/graph.ts`: jobs -> `{nodes, edges}` with Zod types. Pure function, table-driven tests.
- P2-T3 [FLASH] Route Handlers `GET /api/repos/[owner]/[repo]/runs` and `GET /api/runs/[id]/graph?repo=o/r`. Tests call the exported `GET` directly with a `Request`.
- P2-T4 [FLASH] `src/lib/cache.ts` TTL cache + rate-limit mapping (403/429 -> 503 with `Retry-After`). Tests.

## Phase 3: Graph UI
- P3-T1 [FLASH] `src/lib/api-client.ts` typed browser client (keeps mock switch). Tests.
- P3-T2 [FLASH] `RunList` component with status badges and repo input. Tests.
- P3-T3 [HIGH-MODEL] `PipelineGraph` with React Flow + dagre layout, memoised custom node, status colours. Tests.
- P3-T4 [FLASH] `useInterval` hook with cleanup; auto refresh while a run is in progress. Fake-timer tests.

## Phase 4: Resource booking
- P4-T1 [FLASH] `migrations/001_bookings.sql` + `src/lib/bookings/repo.ts` (pg). Testcontainers integration test (`*.int.test.ts`).
- P4-T2 [HIGH-MODEL] `src/lib/bookings/service.ts`: overlap rules; unit tests (touching, nested, equal, partial).
- P4-T3 [FLASH] Route Handlers `POST/GET /api/bookings`, `DELETE /api/bookings/[id]`. Tests.
- P4-T4 [FLASH] `BookingPanel` client component: list, form, conflict message. Tests.

## Phase 5: Performance and quality
- P5-T1 [FLASH] Render a 2,000-node synthetic graph; record numbers in `docs/PERFORMANCE.md`.
- P5-T2 [HIGH-MODEL] Memory-leak test in Playwright (mount/unmount 200 times, assert heap growth < 20 MB).
- P5-T3 [FLASH] Playwright e2e flow + `.github/workflows/e2e.yml`.

## Phase 6: Release
- P6-T1 [FLASH] README screenshots/GIF, badges.
- P6-T2 [HIGH-MODEL] Final review with `prompts/review-prompt.md`; fix findings.
