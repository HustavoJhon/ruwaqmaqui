# Task Specifications · EPIC-01

26 especificaciones de tarea (T01–T26), una por archivo, derivadas de `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`. Cada archivo es autocontenido: incluye el contexto del estado actual del repositorio y las referencias cruzadas necesarias para que un agente pueda implementar esa tarea específica sin volver a leer la serie estratégica completa.

| Bloque | Tareas |
|---|---|
| 1 — Monorepo y tooling | T01–T10 |
| 2 — Base de datos a PostgreSQL | T11–T18 |
| 3 — CI/CD básico | T19–T21 |
| 4 — Observabilidad mínima | T22–T24 |
| 5 — Cierre de EPIC-01 | T25–T26 |

El orden, las dependencias y los bloqueos entre tareas están fijados en `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, §2, §8, §9) — esta carpeta no los repite, cada especificación individual referencia esa fuente.

Estado de esta carpeta: 26/26 especificaciones escritas. Además, [`T07a`](T07a-corregir-ruta-api-auth.md) fue aprobada y ejecutada ([ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md)). [`T10a`](T10a-typecheck-en-hooks.md) fue aprobada (opción A) y ejecutada. [`T10b`](T10b-cache-turbo-tsconfig-base.md) y [`T10c`](T10c-cache-typecheck-precommit.md) fueron aprobadas y ejecutadas. Las especificaciones del bloque 2 (T11–T15, T17, T18) y T20 llevan las enmiendas aprobadas el 2026-12-05 ([ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, D1–D8): T14 se divide en T14a y T14b dentro de su propio archivo y T11 queda aplazada (D7). El 2026-12-17 se aprobó D7 (D7.1–D7.8: Neon, solo staging; ADR-0006 «Resolución de D7»): T11 deja de estar aplazada y queda pendiente de provisión. El estado de ejecución de cada tarea **no** se lleva aquí: su única fuente es [`docs/development/PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md) (a 2026-11-15, T01–T06 están cerradas).
