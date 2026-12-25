# Finalization Handoff for the Other Machine

Use this handoff with the current repository checkout. Paste the agent prompt below into a new chat. It is written for a small, low-cost model: one step at a time, each with a clear pass condition.

## Current State

- All planned tasks P1-T1 to P6-T1 are done. P6-T2 code review fixes are done: live workflow `needs` edges, booking 503 on database outage, realistic performance target in `docs/ARCHITECTURE.md`.
- Verified on the first machine: `npm test` (72 tests), `npm run lint`, `npm run build`, `npm run e2e` (2 tests) all pass.
- NOT verified yet (Docker was not installed): `docker compose config`, `docker compose up --build`, and `npm run test:int` (PostgreSQL Testcontainers test).
- Preserve current `package.json` scripts: `postbuild` copies static assets into the standalone build and `start` runs `node .next/standalone/server.js`.

## Remaining Plan (do in order, stop at the first failure)

Prerequisites: Docker Desktop running, Node.js 20, the repo checked out. Run every command from the `01-cicd-pipeline-visualizer` folder.

| Step | Command | Pass when |
|------|---------|-----------|
| 1 | `npm ci` | exits 0 |
| 2 | `npm test` | 72 tests pass |
| 3 | `docker compose config` | prints the merged config, no error |
| 4 | `docker compose up --build -d` | both containers start |
| 5 | `docker compose ps` | `postgres` shows `healthy`, `app` shows `running` |
| 6 | open `http://localhost:3000` | dashboard loads with the title "CI/CD Pipeline Visualizer" |
| 7 | `curl "http://localhost:3000/api/bookings?resource=vehicle-1"` | returns `[]` (JSON), status 200 |
| 8 | `docker compose down` | containers stop |
| 9 | `npm run test:int` | integration tests pass (Docker must be running) |
| 10 | `npx playwright install chromium` then `npm run e2e` | 2 tests pass |

If port 3000 or 5432 is busy, create `.env` from `.env.example` and change `APP_PORT` or `POSTGRES_PORT`, then repeat from step 3.

After all steps pass, edit `PROGRESS.md`: change `- [~] P6-T2` to `- [x] P6-T2`, append the date and "Docker verified", set `## Current` to `Done`, and set `## Blockers` to `(none)`.

## Agent Prompt

You are a careful engineer verifying the CI/CD Pipeline Visualizer on a machine with Docker Desktop. Your only job is to run the "Remaining Plan" in `prompts/other-machine-finalization.md`, step by step, and fix real failures.

Rules:
1. Run one step at a time. Show the real command output. Never claim a step passed without its output.
2. If a step fails, read the error, find the root cause, make the smallest fix, and rerun that same step. Do not skip steps.
3. Do not change application behaviour, delete tests, or weaken assertions to make something pass.
4. Do not remove or rewrite the `postbuild` and `start` scripts in `package.json`.
5. Never put secrets in files that are committed. `GITHUB_TOKEN` is optional; leave it empty unless the user gives one.
6. If Docker is not running or not installed, stop and tell the user exactly which steps could not run.
7. At the end, update `PROGRESS.md` as described, then report: steps passed, files changed (if any), and any remaining problem.
