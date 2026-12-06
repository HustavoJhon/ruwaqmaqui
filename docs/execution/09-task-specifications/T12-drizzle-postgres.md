# T12 · Migrar `drizzle.config.ts` y esquema a dialecto PostgreSQL

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D1, D3, D4 y D8).** El esquema debe ser compatible con la versión **instalada** de Better Auth y se verifica con una prueba automatizada. Ver «Enmienda aprobada» y los AC vigentes. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Objetivo
Actualizar `drizzle.config.ts` de dialecto `sqlite` a `postgres`, y reubicar el esquema actual (`users`, `sessions`, `accounts`, `verifications`) a `packages/db/schema/`.

## Contexto
`drizzle.config.ts` actual:
```
schema: "./src/server/db/schema.ts"
out: "./drizzle"
dialect: "sqlite"
dbCredentials: { url: process.env.DATABASE_URL ?? "./data/sqlite.db" }
```
Tras T05, el esquema ya vive en `packages/db` (reubicado mecánicamente, sin cambio de dialecto todavía). Esta tarea cambia el dialecto y ajusta las rutas de `drizzle.config.ts` para apuntar a la nueva ubicación.

## Justificación
Es la corrección más urgente identificada en toda la Arquitectura Técnica (`ARQ §06`, `ARQ §18` ADR-002: "migrar antes de modelar un solo dominio de negocio, mientras el esquema es trivial"). El esquema actual son solo 4 tablas de autenticación — el costo de este cambio hoy es mínimo comparado con hacerlo después con datos reales.

## Entradas
- `drizzle.config.ts` reubicado (post-T05).
- Esquema Drizzle actual (`users`, `sessions`, `accounts`, `verifications`) en `packages/db`.

## Salidas esperadas
- `drizzle.config.ts` con `dialect: "postgres"` y `dbCredentials.url` apuntando a una variable de entorno de conexión Postgres.
- Esquema organizado en `packages/db/schema/` (según convención de `docs/architecture/09-migraciones/estrategia-migraciones.md`: un archivo de esquema por módulo — en este punto, todavía un único archivo de auth, dado que EPIC-02 es quien reorganizará esto por módulo real).

## Dependencias
- T04 completada (estructura de `packages/db` existente). No depende de T11 — se valida contra Postgres local (ver T14).

## Archivos que probablemente serán creados o modificados
- `drizzle.config.ts`
- `packages/db/schema/*.ts` (esquema reubicado y con tipos de columna ajustados al dialecto Postgres donde el dialecto anterior usaba tipos específicos de SQLite)

## Riesgos específicos
- Tipos de columna que eran válidos en SQLite (ej. `integer` para booleanos) requieren su equivalente correcto en Postgres (`boolean` nativo) — un mapeo automático incorrecto puede compilar pero comportarse distinto en tiempo de ejecución. Verificar tabla por tabla, no asumir traducción automática perfecta.

## Enmienda aprobada (D1, D3, D8)

- **Ubicación (D3):** `packages/db/schema/identity.ts` (las tablas pertenecen al módulo `identity`). La carpeta de migraciones pasa a `packages/db/migrations/` (la crea T13).
- **Dialecto:** `drizzle-kit` 0.31 usa el literal `"postgresql"` (no `"postgres"`, como decía el texto original). El adaptador de Better Auth usa `provider: "pg"`, que se activa en T15 junto con el driver, porque el proveedor debe coincidir con la instancia de Drizzle en ejecución.
- **Compatibilidad con Better Auth (D1):** las cuatro tablas incluyen todos los campos de `getAuthTables()` de `better-auth` 1.6.23: `users.image`; `name` obligatorio; `sessions.token` único, `ip_address`, `user_agent`; las columnas de `accounts`, incluida `password`; `created_at`/`updated_at` en todas. Fechas en `timestamptz`, `email_verified` en `boolean`, FK `ON DELETE CASCADE` e índices en `user_id`. Los `id` siguen siendo `text`, generados por Better Auth (T16 no aplica aquí).
- **Prueba (D1, D8):** una prueba de `bun test` compara el esquema con `getAuthTables()` de la versión instalada: nombres, obligatoriedad, tipos, unicidad y referencias. No necesita base de datos y se ejecuta siempre.
- **Sin cambio de runtime:** la conexión `bun:sqlite` y el esquema SQLite siguen activos hasta T15. SQLite no se elimina antes de verificar PostgreSQL.
- `drizzle.config.ts` sin fallback a SQLite: la URL solo se toma de `DATABASE_URL`.

## Acceptance Criteria

AC vigentes (enmienda D1):

- [x] Given `drizzle.config.ts` actualizado (`dialect: "postgresql"`, esquema en `packages/db/schema/identity.ts`), when se ejecuta `drizzle-kit generate` contra un directorio temporal, then genera SQL de PostgreSQL válido (sin sintaxis SQLite). La migración versionada la produce T13.
- [x] Given el esquema, when se inspeccionan los tipos de columna, then `email_verified` es `boolean` y todas las fechas son `timestamp with time zone`.
- [x] Given la prueba de compatibilidad, when se ejecuta con `bun test`, then cada campo de `getAuthTables()` de la versión instalada de Better Auth existe con la obligatoriedad, el tipo, la unicidad y la referencia (`ON DELETE CASCADE`) correctos, y no hay columnas obligatorias sin valor que Better Auth no rellene.
- [x] Given el repositorio, when se ejecutan `typecheck`, `lint`, `test` y `build`, then pasan, y el runtime sigue funcionando sobre SQLite.

Verificados en la [sesión 016](../../development/sessions/2026-12-05-session-016.md) (commits `7db6751`, `0415a42`, `4bd5560`).

AC originales (sustituidos por los anteriores):

- ~~Given `drizzle.config.ts` actualizado, when se ejecuta `drizzle-kit generate`, then genera SQL válido para PostgreSQL (sintaxis `CREATE TABLE` compatible, no la sintaxis SQLite original).~~
- ~~Given el esquema reubicado, when se inspeccionan los tipos de columna (especialmente `email_verified`, que era `integer` con `mode: boolean` en SQLite), then usan el tipo nativo correcto de Postgres.~~

## Definition of Done
- `drizzle.config.ts` apunta a dialecto `postgres` y a la ubicación correcta del esquema.
- El esquema compila y genera SQL válido para Postgres (verificado formalmente en T13).

## Estrategia de pruebas
Validación por generación de SQL (T13) — esta tarea en sí no ejecuta contra una base de datos real todavía.

## Validación manual
Inspección manual del SQL generado por `drizzle-kit generate` comparándolo campo por campo contra el esquema TypeScript de origen.

## Rollback
Revertir `drizzle.config.ts` al dialecto `sqlite` y el esquema a sus tipos originales — posible sin pérdida dado que en este punto todavía no hay una migración aplicada a ninguna base de datos real (eso es T14).

## Artefactos esperados
`drizzle.config.ts` actualizado; esquema en `packages/db/schema/` con tipos de columna correctos para PostgreSQL.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T12)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
