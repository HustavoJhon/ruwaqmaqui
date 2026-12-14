# Runbook · Base de datos

## Conexión

Una única base de datos PostgreSQL física; propiedad lógica dividida por módulo (`docs/architecture/09-migraciones/estrategia-migraciones.md`). La cadena de conexión vive en `DATABASE_URL` (ver `.env.example`), validada al arranque por el esquema de `packages/config`.

**Estado actual (desde T15):** PostgreSQL es el runtime; SQLite ya no se usa.
- `packages/db/src/index.ts` crea un único cliente `postgres` (postgres.js) por proceso y lo usa con `drizzle-orm/postgres-js` y el esquema de `packages/db/schema/`.
- Exporta `db`, `client`, `schema`, `checkDatabaseConnection()` y `closeDatabase()`.
- `DATABASE_URL` se valida con el esquema central de `packages/config` (T17, ver `RUNBOOKS/configuration.md`). Si falta, no es una URL, no usa `postgres://` o `postgresql://` o no tiene host, importar el paquete lanza un `EnvError` que nombra la variable y no la repite.
- Importar no abre conexiones. `apps/api` ejecuta `checkDatabaseConnection()` antes de servir y no arranca si PostgreSQL no responde; el error indica host, puerto y base, sin credenciales.
- Con `SIGINT`/`SIGTERM`, cierra el pool.
- Better Auth usa `drizzleAdapter(db, { provider: "pg" })` sobre las cuatro tablas de `identity`.
- Variables y plantilla: `.env.example` y `RUNBOOKS/configuration.md` (T17).

## Convención de esquema

Cada módulo define su propio archivo de esquema:
```
packages/db/schema/
├── identity.ts
├── artisan-identity.ts
├── craft-taxonomy.ts
├── catalog.ts
├── commerce.ts
└── ...
```

Todos se componen en una única instancia de Drizle para la aplicación, pero **solo el equipo propietario de un módulo modifica el esquema de sus propias tablas** (`docs/architecture/02-modulos/registro-modulos.md`, regla de ownership).

### Identificadores de tablas nuevas (T16)

Toda tabla nueva desde EPIC-02 usa una columna `id` de tipo `uuid` con un UUIDv7 generado por `generateId()` de `@ruwaqmaqui/core` (ordenable por tiempo; ver [DEC-001](../../development/decisions/DEC-LOG.md)):

```ts
import { generateId } from "@ruwaqmaqui/core";
import { pgTable, uuid } from "drizzle-orm/pg-core";

export const craftTerms = pgTable("craft_terms", {
  id: uuid("id").primaryKey().$defaultFn(generateId),
  // ...
});
```

Las 4 tablas de autenticación (`users`, `sessions`, `accounts`, `verifications`) mantienen `id text` generado por Better Auth: no se migran.

## Regla de acceso

Ningún módulo hace `JOIN` o `SELECT` directo contra las tablas de otro módulo. Si necesitas un dato de otro módulo, lo pides a través de su contrato público (`docs/architecture/04-contratos/<módulo>.md`), nunca accediendo a su tabla — más lento que un `JOIN`, pero es el costo aceptado a cambio de poder migrar o extraer un módulo sin romper a los demás.

## Añadir una tabla nueva

1. Confirma que la tabla pertenece a tu módulo (ownership).
2. Añádela en `packages/db/schema/<tu-módulo>.ts`.
3. Usa ULID/UUIDv7 para la columna `id` (`packages/core`, utilidad ya definida en `docs/execution/09-task-specifications/T16-convencion-ulid.md`).
4. Incluye las columnas de auditoría estándar: `created_at`, `updated_at`, `deleted_at` (nullable).
5. Genera la migración — ver `RUNBOOKS/migrations.md`.

## Comandos

| Acción | Comando |
|---|---|
| Generar migración a partir del esquema | `bun run db:generate` |
| Aplicar migraciones versionadas (`DATABASE_URL` obligatoria) | `bun run db:migrate` |
| Aplicar esquema directo (solo dev/prueba) | `bun run db:push` |
| PostgreSQL 18 local y desechable | `docker compose -f compose.dev.yml up -d --wait` (ver `RUNBOOKS/migrations.md`) |
| Pruebas de integración (migración, conexión, adaptador de Better Auth) | `TEST_DATABASE_URL=… bun --cwd=packages/db test` y `bun --cwd=packages/auth test` |
| Pruebas HTTP de autenticación (registro, login, sesión, logout) | `TEST_DATABASE_URL=… bun --cwd=apps/api test` (ver `RUNBOOKS/authentication.md`) |
| Inspección visual (Drizzle Studio) | `bun run db:studio` |

## Referencias
- `docs/architecture/09-migraciones/estrategia-migraciones.md`
- `docs/architecture/03-dependencias/dependencias-permitidas.md`
- `RUNBOOKS/migrations.md`
- `RUNBOOKS/authentication.md`
