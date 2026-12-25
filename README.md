# CI/CD Pipeline Visualizer

![Node.js 20](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js&logoColor=white)
[![CI: GitHub Actions](https://img.shields.io/badge/CI-GitHub_Actions-blue?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![E2E: Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?logo=playwright&logoColor=white)](.github/workflows/e2e.yml)

An open-source Next.js app that visualizes GitHub Actions runs as an interactive job graph and lets teams reserve shared resources with overlap detection.

![Dashboard with a selected pipeline graph and resource bookings](docs/images/dashboard.png)

## Features
- Dynamic node/edge rendering of workflow jobs and their dependencies (React Flow).
- Run status, duration and failure highlighting; auto refresh.
- Resource booking: reserve a named environment for a time window, with conflict detection.
- Performance focus: memoised rendering, memory-leak test.

## Stack (pinned)
Node 20, Next.js 15 (App Router, Route Handlers, standalone output), React 19, TypeScript 5, Zod, pg, @xyflow/react 12, @dagrejs/dagre, Vitest, Testing Library, Playwright, PostgreSQL 16 (via Docker).

One app, one package: the UI (React Server and Client Components) and API (`src/app/api/**/route.ts`) live together.

## Architecture

![Architecture: browser, Next.js routes and services, GitHub API, cache, and PostgreSQL](docs/images/architecture.svg)

## Quick Start

### Local development

Requires Node.js 20. Copy `.env.example` to `.env.local` and add a read-only `GITHUB_TOKEN` to use live GitHub data. Mock mode needs no token.

```powershell
Copy-Item .env.example .env.local
.\scripts\dev.ps1
```

On macOS/Linux, run `cp .env.example .env.local` and `bash scripts/dev.sh`. The mock dashboard opens at `http://localhost:3000`.

Run checks with `npm test`, `npm run lint`, and `npm run e2e`. The E2E command builds the app and starts its standalone production server.

### Docker Desktop

Docker Compose does not require `.env.local`. To provide a token or customize ports, copy `.env.example` to `.env` and set `GITHUB_TOKEN`, `APP_PORT` (default `3000`), or `POSTGRES_PORT` (default `5432`). Then run:

```powershell
docker compose up --build
```

Open `http://localhost:3000`. PostgreSQL is available to host tools at `localhost:5432`; the app connects to it through the Compose service network. Stop the stack with `docker compose down`.

## Docs
- [Architecture](docs/ARCHITECTURE.md)
- [User guide](docs/USER_GUIDE.md)
- [Working with the repo](docs/CONTRIBUTING.md)
- [Implementation plan](IMPLEMENTATION_PLAN.md), [Progress](PROGRESS.md), [Agent prompts](prompts/)
