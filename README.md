# ruwaqmaqui

International marketplace connecting Peruvian artisans and artisan communities with buyers worldwide, with artisans as the protagonists.

**Documentation:** start at [`docs/README.md`](docs/README.md), which covers product vision, architecture, roadmap and the progress tracker.

Built with **TanStack Router** + **Bun** + **Drizzle ORM** + **Better Auth** + **Hono** + **Docker**. The database is PostgreSQL (runtime switched from SQLite in EPIC-01, task T15).

## Stack

| Layer | Tool |
|-------|------|
| Runtime | Bun 1.3 |
| Frontend | React 19, TanStack Router, Vite 8 |
| Backend | Hono 4 (Bun server) |
| Auth | Better Auth (email/password) |
| Database | PostgreSQL 18 via `postgres` (postgres.js) + Drizzle ORM |
| Linter | Oxlint |
| Formatter | Oxfmt |
| Container | Docker + Compose |

## Scripts

```bash
bun run dev            # client + server (dev)
bun run dev:client     # Vite dev server only
bun run dev:server     # Bun server with --watch
bun run build          # build client
bun run start          # production server
bun run lint           # Oxlint
bun run format         # Oxfmt check
bun run format:fix     # Oxfmt write
bun run typecheck      # tsc --noEmit
bun run db:generate    # generate PostgreSQL migrations in packages/db/migrations
bun run db:migrate     # apply pending migrations (requires DATABASE_URL)
bun run db:seed        # load craft taxonomy seed data, idempotent (requires DATABASE_URL)
bun run db:push        # push schema directly (disposable databases only)
bun run db:studio      # Drizzle Studio (web UI)
bun run gen:routes     # regenerate TanStack route tree
```

## ENV

```env
DATABASE_URL=postgres://user:password@127.0.0.1:55432/ruwaqmaqui_dev   # required, no default
PORT=3000
NODE_ENV=development
```

`apps/api` refuses to start without a reachable PostgreSQL. For local development, start the disposable database in `compose.dev.yml` and apply the migrations (see [`docs/implementation/RUNBOOKS/migrations.md`](docs/implementation/RUNBOOKS/migrations.md)).

## Docker

The `Dockerfile` builds the production image of `apps/api` (`bun apps/api/src/main.ts`, which also serves the compiled web). `docker-compose.yml` runs that image against an external PostgreSQL; it has no database service and no credentials:

```bash
export DATABASE_URL=... BETTER_AUTH_SECRET=... BETTER_AUTH_URL=...   # never in versioned files
docker compose up --build
```

To try it locally with the disposable database of `compose.dev.yml`, see [`docs/implementation/RUNBOOKS/docker.md`](docs/implementation/RUNBOOKS/docker.md).

## Project structure

Bun workspaces + Turborepo monorepo (modular monolith, see [`docs/architecture/01-repositorio/estructura-fisica.md`](docs/architecture/01-repositorio/estructura-fisica.md)):

```
apps/
├── web/        → React 19 + TanStack Router (Vite)
├── api/        → Hono server (src/main.ts)
└── site/       → public SEO surface (placeholder)
modules/        → one workspace package per bounded context (scaffolded, no logic yet)
packages/
├── db/         → Drizzle PostgreSQL client (src/), schema (schema/), migrations (migrations/)
├── auth/       → Better Auth adapter
└── core, events, validation, api-client, ui, i18n, config  → shared kernel (stubs)
docs/           → all project documentation
```
