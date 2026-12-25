# User Guide

## Run with mock data (no token, no database)
`scripts/dev.ps1` (or `scripts/dev.sh`), then open http://localhost:3000.

## Run for real
1. `cp .env.example .env.local` and set `GITHUB_TOKEN` (fine-grained token, public read access).
2. Development: `npm run dev` (needs Postgres for bookings: `docker compose up -d postgres`).
3. Full stack in Docker: `scripts/up.ps1` (or `.sh`), open http://localhost:3000. Stop with `scripts/down.ps1`.

## Use it
1. Enter a repository such as `owner/repo` and press Load.
2. Click a run to see its job graph. Colours: green success, red failure, blue running, grey queued.
3. Open the Bookings panel, pick a resource and a time window, press Reserve. Overlaps are rejected with a message.

## Configuration
| Variable | Meaning | Default |
|----------|---------|---------|
| GITHUB_TOKEN | GitHub API token (server only) | none |
| DATABASE_URL | Postgres URL | `postgres://app:app@localhost:5432/app` |
| CACHE_TTL_SECONDS | GitHub cache | 30 |
| NEXT_PUBLIC_USE_MOCKS | `true` = use fixtures in the browser | false |

## Troubleshooting
- "Rate limited": add a token or wait for the retry time.
- Blank graph: the run has no jobs yet; wait and refresh.
- Port 3000 in use: `npm run dev -- -p 3001`.
