# T18 · Gate — verificar `db:studio`/`db:generate`/`db:push` contra PostgreSQL

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D2 y D6).** El gate verifica también `bun run db:migrate` (aplicar migraciones de forma versionada contra un PostgreSQL desechable; dos ejecuciones seguidas, la segunda sin cambios). `db:push` se prueba solo en un entorno desechable, nunca con datos reales. Depende de T17 y de **T14b**. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Resultado (2026-12-13)

Verificado en la [sesión 023](../../development/sessions/2026-12-13-session-023.md) contra **PostgreSQL 18.7** desechable (`compose.dev.yml`, solo `127.0.0.1`). Además del gate, se corrigieron los errores silenciosos de `db:migrate` que T14a y T15 habían dejado para esta tarea.

- [x] **`db:studio`** arranca en `127.0.0.1:4983` («Drizzle Studio is up and running»).
  - Su backend devuelve el esquema (`identity.ts`) y, mediante el proxy de consultas que usa la interfaz, lista las tablas migradas.
  - La respuesta no incluye la contraseña. Se detuvo por su PID.
  - No se abrió la interfaz web, que se sirve desde el dominio externo `local.drizzle.studio`.
- [x] **`db:generate`**, sobre un cambio de prueba en un worktree desechable (tabla `t18_probe` con `id uuid`), genera `0001_*.sql` con `CREATE TABLE … "id" uuid PRIMARY KEY NOT NULL …`, sin `DATABASE_URL`.
  - `db:migrate` lo aplica sobre una base nueva (2 migraciones registradas, 5 tablas).
  - El worktree se eliminó; el repositorio no tiene cambios de esquema ni de migraciones.
- [x] **`db:push`**, autorizado expresamente y ejecutado una sola vez sobre una base vacía del contenedor desechable: «Changes applied», exit 0. El catálogo (columnas, tipos, nulabilidad, valores por defecto, índices y restricciones) es idéntico, línea a línea (75 líneas), al de una base migrada con `db:migrate`.
- [x] **`db:migrate` (enmienda D6):** la primera ejecución aplica y la segunda no cambia nada (1 fila en `__drizzle_migrations`). Una migración con un error SQL no deja cambios parciales ni se registra.

### Errores silenciosos de `drizzle-kit migrate`

- **Causa raíz.** `renderWithTask` captura el error y llama a `TaskTerminal.reject(err)`, pero `MigrateProgress.render("rejected", err)` ignora `err` y vuelve a pintar `applying migrations...`; después ejecuta `process.exit(1)`. Una URL mal formada falla antes y sin capturar: el *stack* de Node imprime `input:` con la URL completa, **incluida la contraseña**. Por su parte, postgres.js acepta `mysql://` y conecta igualmente.
- **0.31.11.** El código es idéntico en ese punto y da los mismos resultados en un proyecto aislado (drizzle-orm 0.45.2, postgres 3.4.11, Bun 1.3.14). Por eso no se actualizó.
- **Corrección**, manteniendo `drizzle-kit migrate` como responsable (D6):
  - `patches/drizzle-kit@0.31.10.patch` (`bun patch`): `MigrateProgress` muestra el mensaje, el código y la causa, y oculta las credenciales de las URL.
  - `drizzle.config.ts` valida `DATABASE_URL`, si está definida, con `postgresUrlCheck` de T17.
  - Detalle y tabla de mensajes: `RUNBOOKS/migrations.md`.
- **Pruebas.** `packages/db/src/migrate-cli.test.ts` ejecuta el script real: 4 casos sin infraestructura y 4 con `TEST_DATABASE_URL`. Sin el parche fallan 3; sin la validación de la configuración, 2.
- **Regresión con PostgreSQL 18.7.** core 16, config 35, db 70, auth 11 y api 22 pasan.

Commits: `9fa79c5`, `c81c9c4`, `8fa1a39`, `21cf4b1`. `a6e5327` reordenó por error el `package.json` histórico y `f2a08ed` lo revierte.

## Objetivo
Confirmar que los tres scripts de Drizzle ya existentes en `package.json` (`db:studio`, `db:generate`, `db:push`) funcionan correctamente contra PostgreSQL, cerrando formalmente el Bloque 2 del Implementation Plan.

## Contexto
Tercer gate del plan. Bloquea T19 (CI) y T22 (observabilidad, que reporta el estado de esta misma conexión) — ninguno de los dos debe empezar con la base de datos todavía en un estado no verificado.

## Justificación
T12-T17 cambiaron dialecto, migración, driver de conexión y configuración de entorno por separado — este gate confirma que, como conjunto, siguen funcionando igual que como el equipo ya los usaba día a día sobre SQLite. Es la prueba de que la migración no solo "compila", sino que es operable.

## Entradas
- Todo el trabajo de T12 a T17, ya cerrado.

## Salidas esperadas
- Confirmación positiva de que los tres scripts operan correctamente contra PostgreSQL (local, dado que no depende de T11).
- Si alguno falla, T19 no comienza hasta resolverlo.

## Dependencias
- T17 completada.

## Archivos que probablemente serán creados o modificados
Ninguno — es una tarea de verificación. Cualquier corrección necesaria se aplica como ajuste a T12-T17, no como cambios nuevos de esta tarea.

## Riesgos específicos
- Verificar solo uno de los tres scripts (por ejemplo, solo `db:push`) y asumir que los otros dos funcionan igual — deben verificarse los tres de forma independiente, dado que cada uno ejercita una ruta distinta de Drizzle Kit.

## Acceptance Criteria
- [ ] Given la base de datos PostgreSQL local migrada, when se ejecuta `bun run db:studio`, then abre correctamente la interfaz de Drizzle Studio mostrando las tablas migradas.
- [ ] Given un cambio de prueba en el esquema (reversible, solo para esta verificación), when se ejecuta `bun run db:generate`, then genera una migración SQL válida para PostgreSQL.
- [ ] Given un entorno de prueba aislado, when se ejecuta `bun run db:push`, then aplica el esquema directamente sin error.

## Definition of Done
- Los tres scripts verificados de forma independiente y exitosa contra PostgreSQL.

## Estrategia de pruebas
Ejecución manual dirigida de cada uno de los tres comandos — no requieren automatización adicional más allá de lo que ya cubren T13/T14.

## Validación manual
Ejecutar `bun run db:studio`, `bun run db:generate` (sobre un cambio de esquema de prueba, revertido después) y `bun run db:push` (sobre un entorno aislado), confirmando el resultado esperado de cada uno.

## Rollback
No aplica — si algún script falla, se corrige la causa en T12-T17 según corresponda; este gate no introduce cambios propios que revertir.

## Artefactos esperados
Ninguno nuevo — confirmación verificada de que el Bloque 2 completo (T11-T18) es operable de extremo a extremo.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T18; §9, "T18 bloquea T19 y T22")
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
