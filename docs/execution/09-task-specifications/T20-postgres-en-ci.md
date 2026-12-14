# T20 · Añadir servicio de PostgreSQL al pipeline de CI

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D8).** En CI, la URL de base de datos de prueba (`TEST_DATABASE_URL`) es **obligatoria**: si falta, el job falla en lugar de omitir las pruebas de integración. La migración se aplica con `db:migrate` (D6). «T14» en los AC se refiere a T14a y T14b. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Estado (2026-12-13): preparada, pendiente de T19

> **Actualización (sesión 025):** T19 añadió el job `test` en `.github/workflows/ci.yml` (`c4410e1`). Tiene un servicio PostgreSQL 18.7 con healthcheck, credenciales efímeras rotadas y enmascaradas, `db:migrate` antes de las pruebas y `turbo run test --affected` con `CI=true`. Se ejecutó localmente con el texto exacto de sus pasos. Los 3 AC de T20 siguen **pendientes** hasta verlo en una ejecución real en GitHub Actions.

**Bloqueada en su parte de workflow.** Depende de **T19**, que no se ha iniciado: no existe `.github/`. Además, ejecutar el workflow real requiere un push que todavía no está autorizado. Con el visto bueno del responsable de producto, en la [sesión 024](../../development/sessions/2026-12-13-session-024.md) se hizo solo la parte que no necesita el workflow:

- **D8, la URL es obligatoria en CI.** `testDatabaseUrl()` (`packages/db/testing.ts`) lanza `TEST_DATABASE_URL es obligatoria en CI…` si `CI` está definida, es distinta de `false`/`0` y falta la URL. En local, sin `CI`, se siguen omitiendo. Las 5 suites de integración (db ×3, auth, api) pasan por ese helper. Lo cubren 14 pruebas en `packages/db/src/testing.test.ts`.
- **Turbo.** `turbo.json`, en la tarea `test`, declara `"env": ["TEST_DATABASE_URL"]`. Antes, el modo estricto la filtraba y en CI las pruebas habrían fallado siempre. Al formar parte del hash, un resultado guardado en caché sin base no se reutiliza con base. `CI` ya la transmite Turbo por defecto (comprobado).
- **Ensayo equivalente a CI**, con PostgreSQL 18.7 desechable, la base aislada `ci_test`, `db:migrate` y `CI=true bunx turbo run test --force` con los 5 paquetes en paralelo sobre la misma base:
  - dos ejecuciones seguidas, config 35, core 16, db 84, auth 11 y api 22: 168 pruebas, 0 fallos, **0 omitidas**;
  - 0 filas restantes y la migración no se repite;
  - la contraseña no aparece en los logs.
- **Negativos:** `CI=true` sin URL → exit 1 (`@ruwaqmaqui/db#test`); PostgreSQL caído → exit 1 (`ECONNREFUSED`).
- El contrato que debe cumplir el job `test` (servicio con healthcheck, credenciales de un solo uso, puerto en el runner, `db:migrate` y `turbo run test`) está documentado en `RUNBOOKS/migrations.md`.

AC pendientes:
- (1) servicio saludable antes de las pruebas;
- (2) migración aplicada en el job;
- (3) mismo resultado en CI que en local.

Los tres requieren `.github/workflows/ci.yml` (T19) y una ejecución real en GitHub Actions.

Commits: `c61206f`, `df8e519`, `5b9685e`, `c79cb91`.

## Objetivo
Añadir un contenedor de servicio de PostgreSQL al workflow de GitHub Actions creado en T19, para que las pruebas de integración que requieren base de datos puedan ejecutarse en CI, no solo en el entorno local del desarrollador.

## Contexto
GitHub Actions soporta contenedores de servicio nativamente (`services:` en la definición del job). Esta tarea reutiliza exactamente la misma migración y esquema ya validados en T14, aplicados ahora dentro del runner de CI en cada ejecución.

## Justificación
Sin esto, el job `test` de T19 no tiene contra qué correr ninguna prueba que dependa de base de datos — y buena parte de la validación real de EPIC-02 en adelante (que sí tendrá lógica de dominio con persistencia) dependerá de que CI pueda ejecutar pruebas de integración reales, no solo unitarias en memoria.

## Entradas
- Workflow base de T19.
- Migración de PostgreSQL de T13, ya validada en T14.

## Salidas esperadas
- El job `test` del workflow de CI levanta un contenedor de PostgreSQL como servicio, aplica la migración al inicio del job, y ejecuta la suite de pruebas contra esa instancia efímera.

## Dependencias
- T19 completada.

## Archivos que probablemente serán creados o modificados
- `.github/workflows/ci.yml` (extendido con la sección `services` y el paso de aplicación de migración antes de correr pruebas)

## Riesgos específicos
- Un servicio de PostgreSQL en CI sin healthcheck de arranque puede hacer que las pruebas empiecen a correr antes de que la base de datos esté lista para aceptar conexiones — configurar explícitamente el healthcheck del servicio, no asumir que está disponible inmediatamente.
- Reutilizar credenciales reales (de T11) en el pipeline de CI en vez de credenciales efímeras propias del contenedor de servicio — el servicio de CI debe ser completamente independiente de la instancia gestionada de T11, con sus propias credenciales de un solo uso definidas en el propio workflow.

## Acceptance Criteria
- [ ] Given el workflow de CI ejecutándose, when el job `test` arranca, then el servicio de PostgreSQL está disponible y saludable antes de que se ejecute cualquier prueba.
- [ ] Given el servicio disponible, when el job aplica la migración de T13, then se aplica correctamente antes de las pruebas.
- [ ] Given las pruebas de integración que requieren base de datos, when corren en CI, then pasan con el mismo resultado que al ejecutarse localmente en T14.

## Definition of Done
- El job `test` del pipeline corre pruebas reales contra un PostgreSQL efímero de CI, de forma reproducible en cada ejecución.

## Estrategia de pruebas
Las pruebas en sí ya existen o se están construyendo en paralelo por otras tareas (T07 dejó una base de humo; T14 validó el flujo de auth); esta tarea provee la infraestructura de CI para que esas pruebas corran automáticamente, no crea pruebas nuevas por sí misma.

## Validación manual
Revisar los logs de una ejecución real del workflow en GitHub Actions, confirmando que el servicio de PostgreSQL arranca, la migración se aplica, y las pruebas se ejecutan contra él sin error de conexión.

## Rollback
Eliminar la sección `services` y los pasos de migración del workflow — el job `test` queda sin base de datos disponible, degradando CI a solo `lint`/`typecheck`/`build` (estado equivalente a después de T19, antes de esta tarea).

## Artefactos esperados
`.github/workflows/ci.yml` con servicio de PostgreSQL funcional para el job `test`.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T20)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.3.1)
- Arquitectura: `docs/architecture/08-testing/estrategia-por-modulo.md`
