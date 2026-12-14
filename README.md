# ruwaqmaqui

International marketplace connecting Peruvian artisans and artisan communities with buyers worldwide, with artisans as the protagonists.

**Documentation:** start at [`docs/README.md`](docs/README.md), which covers product vision, architecture, roadmap and the progress tracker.

Built with **TanStack Router** + **Bun** + **Drizzle ORM** + **Better Auth** + **Hono** + **Docker**. The database is currently SQLite and is being migrated to PostgreSQL (EPIC-01, tasks T11–T18).

## Stack

| Layer | Tool |
|-------|------|
| Runtime | Bun 1.3 |
| Frontend | React 19, TanStack Router, Vite 8 |
| Backend | Hono 4 (Bun server) |
| Auth | Better Auth (email/password) |
| Database | SQLite via `bun:sqlite` + Drizzle ORM |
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
bun run db:push        # push schema directly (disposable databases only)
bun run db:studio      # Drizzle Studio (web UI)
bun run gen:routes     # regenerate TanStack route tree
```

## ENV

```env
DATABASE_URL=./data/sqlite.db
PORT=3000
NODE_ENV=development
```

## Docker

```bash
docker compose up --build
```

## Project structure

Bun workspaces + Turborepo monorepo (modular monolith, see [`docs/architecture/01-repositorio/estructura-fisica.md`](docs/architecture/01-repositorio/estructura-fisica.md)):

```
apps/
├── web/        → React 19 + TanStack Router (Vite)
├── api/        → Hono server (src/main.ts)
└── site/       → public SEO surface (placeholder)
modules/        → one workspace package per bounded context (scaffolded, no logic yet)
packages/
├── db/         → Drizzle client + schema (src/)
├── auth/       → Better Auth adapter
└── core, events, validation, api-client, ui, i18n, config  → shared kernel (stubs)
docs/           → all project documentation
```
