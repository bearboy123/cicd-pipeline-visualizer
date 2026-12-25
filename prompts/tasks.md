# Task prompts (paste after the system prompt)

Each prompt is self-contained. Replace nothing unless in <angle brackets>.

## P1-T1 [HIGH-MODEL] Next.js skeleton
Create a single Next.js 15 App Router project at the repo root (do not run `create-next-app`; write the files). Files: `package.json` (scripts `dev`, `build` = `next build`, `start`, `test` = `vitest run`, `test:int`, `lint` = `tsc --noEmit && eslint .`, `e2e`), `tsconfig.json` (strict, path alias `@/*` -> `src/*`), `next.config.ts` (`output: 'standalone'`), `eslint.config.mjs` (flat config with typescript-eslint and react-hooks), `vitest.config.mts`, `vitest.int.config.mts`, `src/test/setup.ts`, `src/app/layout.tsx`, `src/app/page.tsx` (heading "CI/CD Pipeline Visualizer"), `src/app/globals.css`, `src/app/api/health/route.ts` (`GET` returns `{status:"ok"}`), `src/app/page.test.tsx`, `src/app/api/health/route.test.ts`. Done when `scripts/build` and `scripts/test` pass.

## P1-T2 [FLASH] Docker
Create `Dockerfile` (multi-stage on node:20-alpine: deps -> build -> runner copying `.next/standalone`, `.next/static`, `public`; runs `node server.js` on port 3000 as non-root) and `docker-compose.yml` with `postgres` (16, user/password/db `app`, healthcheck, port 5432) and `app` (build `.`, port 3000, `env_file: .env.local`, `DATABASE_URL` pointing at `postgres`, depends on healthy postgres). Add `.dockerignore`. Done when `docker compose config` prints without errors.

## P1-T3 [FLASH] Walking-skeleton UI (mock data)
Install `@xyflow/react` 12. Create `src/mocks/runs.json` and `src/mocks/graph.json` (3 runs; a graph of 5 jobs: build -> test-unit, test-e2e -> deploy, plus lint; mixed statuses, fixed x/y positions). Create `src/lib/api-client.ts`: `getRuns(repo)` and `getGraph(repo, runId)` return fixtures when `process.env.NEXT_PUBLIC_USE_MOCKS === 'true'`, else fetch `/api/...`. Create client components `src/components/RunList.tsx` and `src/components/PipelineGraph.tsx` (basic React Flow, fixed positions, import `@xyflow/react/dist/style.css`) and `src/components/Dashboard.tsx` (`'use client'`; left panel runs, right panel graph of the selected run); render `<Dashboard />` from `page.tsx`. Create `scripts/dev.ps1` and `scripts/dev.sh` that set `NEXT_PUBLIC_USE_MOCKS=true` and run `npm run dev`. Tests: Dashboard renders runs; clicking one shows 5 nodes. End with How to see it.

## P2-T1 [FLASH] GitHub client
Create `src/lib/github/client.ts` and `client.test.ts`. Export `getRuns(owner, repo)` and `getJobs(owner, repo, runId)` using global `fetch` and `process.env.GITHUB_TOKEN`. Endpoints: `https://api.github.com/repos/{o}/{r}/actions/runs` and `/repos/{o}/{r}/actions/runs/{id}/jobs`. Map responses to small typed objects. Throw a typed `GitHubError` with `status` and `retryAfter`. Tests mock `fetch` (`vi.stubGlobal`); cover success, 404, 403 rate limit.

## P2-T2 [FLASH] Graph builder
Create `src/lib/graph.ts` + test. `buildGraph(jobs)` returns `{nodes:[{id,label,status,durationMs}], edges:[{source,target}]}` with Zod schemas exported. Dependencies come from a `needs: string[]` field. Table-driven tests: no deps, chain, diamond, unknown dependency ignored.

## P2-T3 [FLASH] Route Handlers
Create `src/app/api/repos/[owner]/[repo]/runs/route.ts` and `src/app/api/runs/[id]/graph/route.ts` (query `repo=owner/repo`) with tests. Validate params with Zod (400 on invalid). Mock `@/lib/github/client` with `vi.mock`. Tests call `GET` directly with a `Request` and `{ params: Promise.resolve({...}) }`.

## P2-T4 [FLASH] Cache and rate limits
Create `src/lib/cache.ts` (TTL map with `get/set`, injectable `now()` clock, TTL from `CACHE_TTL_SECONDS`) + test; use it in both Route Handlers. Map `GitHubError` 403/429 to HTTP 503 with a `Retry-After` header. Tests.

## P3-T1 [FLASH] API client
Extend `src/lib/api-client.ts` + test: typed responses using the Zod schemas from `@/lib/graph`, throw on non-2xx with the server message. Keep the mock switch working.

## P3-T2 [FLASH] RunList
Update `src/components/RunList.tsx` + test: repo input with Load button, list with name, status badge, relative time. Test that clicking calls `onSelect` and Load calls `onLoad(repo)`.

## P3-T3 [HIGH-MODEL] PipelineGraph
Update `src/components/PipelineGraph.tsx` + test: dagre layout (`@dagrejs/dagre`) instead of fixed positions, custom node type memoised with `React.memo`, status maps to a CSS class. Test node count and status classes.

## P3-T4 [FLASH] useInterval and auto refresh
Create `src/hooks/useInterval.ts` + test with fake timers (clears on unmount and when delay is null). Use it in Dashboard to refresh the graph every 5 s while the run is `in_progress` or `queued`.

## P4-T1 [FLASH] Bookings persistence
Create `migrations/001_bookings.sql` (`CREATE EXTENSION IF NOT EXISTS btree_gist;` table `bookings(id serial primary key, resource text not null, during tstzrange not null, owner text not null, created_at timestamptz default now())` with `EXCLUDE USING gist (resource WITH =, during WITH &&)`), `src/lib/db.ts` (pg Pool singleton from `DATABASE_URL`), `src/lib/bookings/repo.ts`, and `src/lib/bookings/repo.int.test.ts` using `@testcontainers/postgresql`. Mount the migration into Postgres in `docker-compose.yml` (`/docker-entrypoint-initdb.d`).

## P4-T2 [HIGH-MODEL] Booking service
Create `src/lib/bookings/service.ts` + tests. `reserve(resource, start, end, owner)` rejects overlaps (touching ends allowed, use `[)` ranges) and invalid ranges, and returns a typed result `{ok:true, booking} | {ok:false, reason}`. Repo injected as an interface. Cover equal, nested, touching, partial overlap, end before start.

## P4-T3 [FLASH] Booking routes
Create `src/app/api/bookings/route.ts` (`POST` 201/409/400, `GET ?resource=`) and `src/app/api/bookings/[id]/route.ts` (`DELETE` 204/404) with tests mocking the service.

## P4-T4 [FLASH] BookingPanel
Create `src/components/BookingPanel.tsx` (`'use client'`) + test: form (resource, start, end, owner), list, shows the server conflict message. Add it to Dashboard. Add booking fixtures to mock mode.

## P5-T1 [FLASH] Performance numbers
Create `src/perf/generateGraph.ts` and `src/perf/graph.bench.ts` (Vitest bench) building and rendering 2,000 nodes. Write measured numbers to `docs/PERFORMANCE.md`.

## P5-T2 [HIGH-MODEL] Leak test
Create `playwright.config.ts` (webServer `npm run build && npm run start`, `NEXT_PUBLIC_USE_MOCKS=true`) and `e2e/leak.spec.ts` (Chromium with `--js-flags=--expose-gc`) that opens/closes the graph 200 times and asserts heap growth below 20 MB. Fix any leak found.

## P5-T3 [FLASH] E2E
Create `e2e/flow.spec.ts` covering select run, view graph, book, conflict (mock mode). Add `.github/workflows/e2e.yml` running `npx playwright install --with-deps chromium` then `npm run e2e`. Keep e2e out of `npm test`.

## P6-T1 [FLASH] README polish
Update README.md with screenshots, architecture image, badges. Do not change code.

## P6-T2 [HIGH-MODEL] Final review
Run `prompts/review-prompt.md` over the whole repo and fix the FIX-FIRST items.
