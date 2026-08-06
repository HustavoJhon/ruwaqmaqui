# Runbook · Desarrollo local del día a día

## Comandos frecuentes

| Acción | Comando |
|---|---|
| Levantar todo (api + web) | `bun run dev` |
| Levantar solo el servidor | `bun run dev:server` |
| Levantar solo el cliente | `bun run dev:client` |
| Lint de todo el monorepo | `bunx turbo run lint` |
| Lint de un paquete específico | `bunx turbo run lint --filter=<módulo>` |
| Typecheck | `bunx turbo run typecheck` |
| Tests de todo el monorepo | `bunx turbo run test` |
| Tests de un módulo específico | `bunx turbo run test --filter=<módulo>` |
| Formatear | `bun run format:fix` |
| Build completo | `bun run build` |

## Trabajar en un módulo específico

Usa siempre el filtro de Turborepo para no esperar al monorepo completo en cada verificación:
```bash
bunx turbo run lint typecheck test --filter=<módulo>
```

Esto es válido tanto para un módulo (`modules/catalog`) como para un paquete (`packages/core`) o una app (`apps/web`).

## Antes de cada commit (aunque el commit lo haga OpenCode, no Claude — ver `docs/development/WORKFLOW.md`)

Los hooks de Husky + lint-staged + Commitlint ya corren automáticamente. Si quieres verificarlo manualmente antes:
```bash
bunx turbo run lint typecheck --filter=[HEAD^1]   # solo lo afectado por tus cambios
```

## Regenerar rutas de TanStack Router

Tras añadir o modificar una ruta en `apps/web/src/routes/`:
```bash
bun run gen:routes
```

## Drizzle Studio (inspección visual de la base de datos)

```bash
bun run db:studio
```

## Referencias
- `docs/architecture/00-principios.md` (principio 1, monorepo modular con Turborepo)
- `RUNBOOKS/database.md`, `RUNBOOKS/troubleshooting.md`
