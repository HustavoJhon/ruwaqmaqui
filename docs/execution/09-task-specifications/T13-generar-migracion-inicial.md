# T13 · Generar la migración inicial de PostgreSQL

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D3 y D6).** La migración se genera en `packages/db/migrations/`. La carpeta raíz `drizzle/` (migración SQLite) se retira del árbol; su historial queda en Git. T13 añade el script `db:migrate` (`drizzle-kit migrate`) como mecanismo versionado para aplicar migraciones; `db:push` nunca se usa con datos reales. AC adicional: `- [x] Given el script db:migrate, when se inspecciona package.json, then existe y apunta a drizzle-kit migrate con la configuración del proyecto.` Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Objetivo
Ejecutar `drizzle-kit generate` a partir del esquema ya actualizado en T12, produciendo la migración SQL inicial de PostgreSQL para las tablas `users`, `sessions`, `accounts`, `verifications`.

## Contexto
La migración SQLite existente (`drizzle/0000_even_vulture.sql`) queda como referencia histórica en el repositorio (parte del historial de Git), pero deja de ser la migración vigente — esta tarea genera su equivalente para PostgreSQL como una migración nueva, no como una edición de la anterior.

## Justificación
Es el paso mecánico que traduce la decisión de dialecto (T12) en un artefacto SQL real, versionado, aplicable (T14). Sin esta migración generada, no hay nada que aplicar contra ninguna base de datos.

## Entradas
- `drizzle.config.ts` y esquema actualizados en T12.

## Salidas esperadas
- Un nuevo archivo de migración SQL en el directorio de migraciones (convención de nombre automática de `drizzle-kit`, según `docs/architecture/09-migraciones/estrategia-migraciones.md`).
- Metadata de migración (`meta/_journal.json` y snapshot) actualizada por la propia herramienta.

## Dependencias
- T12 completada.

## Archivos que probablemente serán creados o modificados
- Nuevo archivo `.sql` en el directorio de migraciones de `packages/db`
- `meta/_journal.json` y snapshot correspondiente (generados automáticamente por `drizzle-kit`)

## Riesgos específicos
- Generar la migración sin haber verificado antes que los tipos de columna son correctos (dependencia directa de la verificación manual de T12) — una migración generada sobre un esquema con tipos incorrectos simplemente traslada el error a SQL real, más costoso de corregir después de aplicarse.

## Acceptance Criteria
- [x] Given el esquema de T12, when se ejecuta `drizzle-kit generate`, then produce un archivo `.sql` con sentencias `CREATE TABLE` válidas para PostgreSQL para las 4 tablas de autenticación.
- [x] Given la migración generada, when se inspecciona manualmente, then las claves foráneas (`sessions.user_id → users.id`, `accounts.user_id → users.id`) están correctamente expresadas en sintaxis PostgreSQL.
- [x] Given la migración generada, when se compara contra el esquema TypeScript de origen, then no hay tablas, columnas o constraints faltantes ni de más.

Verificados en la [sesión 017](../../development/sessions/2026-12-13-session-017.md):

- Migración `packages/db/migrations/0000_outstanding_otto_octavius.sql`, con `meta/_journal.json` (dialecto `postgresql`) y `meta/0000_snapshot.json`.
- Revisión manual campo por campo, más una comparación automática del snapshot con los metadatos de `identity.ts`: 0 diferencias.
- Una segunda ejecución de `db:generate` responde "No schema changes".
- `db:migrate` añadido (AC adicional).
- `drizzle/` retirado del árbol (D3); su historial queda en Git.

Commits: `a2c4255`, `8e6ec6c`, `f673e06`.

La aplicación sobre PostgreSQL (incluida la segunda ejecución de `db:migrate` sin cambios) **no** forma parte de T13: es T14a.

## Definition of Done
- Migración SQL generada, versionada en el repositorio, revisada manualmente campo por campo antes de pasar a T14.

## Estrategia de pruebas
La prueba real de esta migración es su aplicación exitosa contra una base de datos real — eso es T14, no esta tarea. T13 se valida por inspección estática del SQL generado.

## Validación manual
Lectura completa del archivo `.sql` generado, confirmando sintaxis PostgreSQL válida (no residuos de sintaxis SQLite) y correspondencia exacta con el esquema de origen.

## Rollback
Eliminar el archivo de migración generado y su metadata asociada; no hay impacto en ninguna base de datos real porque esta tarea no aplica nada, solo genera el artefacto.

## Artefactos esperados
Archivo de migración SQL para PostgreSQL, versionado en `packages/db`, listo para aplicarse en T14.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T13)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
