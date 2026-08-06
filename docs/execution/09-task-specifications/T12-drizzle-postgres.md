# T12 · Migrar `drizzle.config.ts` y esquema a dialecto PostgreSQL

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

## Acceptance Criteria
- [ ] Given `drizzle.config.ts` actualizado, when se ejecuta `drizzle-kit generate`, then genera SQL válido para PostgreSQL (sintaxis `CREATE TABLE` compatible, no la sintaxis SQLite original).
- [ ] Given el esquema reubicado, when se inspeccionan los tipos de columna (especialmente `email_verified`, que era `integer` con `mode: boolean` en SQLite), then usan el tipo nativo correcto de Postgres.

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
