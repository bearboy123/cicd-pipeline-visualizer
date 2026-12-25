# Architecture: CI/CD Pipeline Visualizer

## Context
```mermaid
flowchart LR
  U[Browser: React Client Components + React Flow] -->|fetch /api/*| N[Next.js server]
  subgraph N[Next.js app]
    P[Pages / Server Components]
    R[Route Handlers src/app/api]
    L[src/lib: github, graph, cache, bookings]
    R --> L
    P --> L
  end
  L -->|HTTPS, token| G[GitHub REST API]
  L --> C[(In-memory TTL cache)]
  L --> DB[(PostgreSQL: bookings)]
```

## Components
| Component | Path | Responsibility |
|-----------|------|----------------|
| GitHub client | `src/lib/github/` | Fetch runs/jobs, handle rate limits (server only) |
| Graph builder | `src/lib/graph.ts` | Pure function: jobs -> nodes/edges |
| Cache | `src/lib/cache.ts` | TTL cache for GitHub responses |
| Booking service | `src/lib/bookings/` | Overlap rules, persistence |
| API | `src/app/api/**/route.ts` | Zod validation, error mapping, thin wrappers over `src/lib` |
| UI | `src/app/`, `src/components/` | Run list, graph, booking panel |

## Data flow (view a run)
1. Client component calls `/api/runs/:id/graph?repo=o/r`.
2. Route Handler checks the cache; on miss calls GitHub for the run's jobs and its workflow file (at the run's commit) to resolve `needs` into edges, builds the graph, caches 30 s. If the workflow file can't be read, jobs render without edges.
3. UI lays out nodes with dagre; polling refreshes while the run is in progress.

## Design decisions
- **ADR-1 Next.js single app:** UI and API in one TypeScript project; one build, one container. Route Handlers replace a separate Express server.
- **ADR-2 Logic in `src/lib`, handlers stay thin:** easy to unit test and for small models to edit.
- **ADR-3 Client-side fetching for the graph:** polling and interactivity; Server Components only for the static shell.
- **ADR-4 Cache in memory:** fine for a single instance; Redis documented as extension.
- **ADR-5 Booking overlap in the service, plus a DB exclusion constraint** (tstzrange + btree_gist).
- **ADR-6 Memoised custom nodes:** typical pipelines (tens of jobs) render instantly; a 2,000-node layered graph measured ~5 s for Dagre layout plus render in jsdom (see `docs/PERFORMANCE.md`). Very deep linear chains (~2,000 jobs) overflow Dagre's recursion; virtualisation or a non-recursive layout is the documented extension.

## Failure handling
GitHub 403/429: 503 with `Retry-After`; UI shows a banner. DB down: bookings return 503; graph still works.

## Security
`GITHUB_TOKEN` is read only in server code (`src/lib`, Route Handlers) and never prefixed with `NEXT_PUBLIC_`. Inputs validated with Zod. Booking `owner` is free text in the demo (no auth); extension: GitHub OAuth (Auth.js) so owner = GitHub user.
