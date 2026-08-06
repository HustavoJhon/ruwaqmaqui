# T19 · Crear el workflow de GitHub Actions

## Objetivo
Crear el pipeline de CI en `.github/workflows/` con los jobs `lint`, `typecheck`, `test`, `build`, usando el grafo de Turborepo para limitar la ejecución a los paquetes afectados por cada cambio.

## Contexto
El repositorio no tiene ningún workflow de CI hasta este punto — todo control de calidad ocurre manualmente o, desde T08-T10, en el pre-commit local. `ARQ §14` ya fija el pipeline objetivo: lint → typecheck → unit → build, con el grafo de afectados de Turborepo para evitar que el tiempo de CI crezca linealmente con el tamaño del monorepo.

## Justificación
Bloqueado hasta ahora porque no había nada coherente que ejecutar en CI (sin monorepo, sin Postgres, sin observabilidad) — con T07 y T18 cerrados, el pipeline tiene una base real sobre la cual correr.

## Entradas
- Estructura de monorepo con Turborepo (T02-T07).
- Scripts `lint`, `typecheck`, `build` ya funcionales localmente.

## Salidas esperadas
- Un archivo de workflow (`.github/workflows/ci.yml` o equivalente) que corre en cada Pull Request y en pushes a `main`.
- Los jobs usan `turbo run <tarea> --filter=[affected]` (o el mecanismo equivalente de Turborepo) para no reconstruir/relintear/retipar paquetes no afectados.

## Dependencias
- T07 completado (gate de Bloque 1) y T18 completado (gate de Bloque 2) — ver `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §2.

## Archivos que probablemente serán creados o modificados
- `.github/workflows/ci.yml` (nuevo)

## Riesgos específicos
- Configurar el pipeline sin el filtro de afectados de Turborepo desde el día uno es más simple pero no escala — dado que `ARQ §14` ya exige esa capacidad, se implementa correctamente desde esta tarea, no como una optimización futura pospuesta indefinidamente.
- El job de `test` fallará o quedará vacío si no hay Postgres disponible en el runner de CI — esa parte específica se completa en T20; esta tarea puede dejar el job de test definido pero dependiente de T20 para ser plenamente funcional.

## Acceptance Criteria
- [ ] Given un Pull Request abierto, when el workflow se dispara, then ejecuta `lint`, `typecheck` y `build` como checks individuales visibles en la interfaz de GitHub.
- [ ] Given un cambio que solo afecta a un paquete (ej. `packages/core`), when el workflow corre, then el tiempo de ejecución y el alcance de las tareas reflejan que solo se procesó ese paquete y sus dependientes, no el monorepo completo.

## Definition of Done
- Workflow versionado, disparado correctamente en PRs y en `main`, con los tres checks base visibles y funcionando (el cuarto, `test`, se completa formalmente en T20-T21).

## Estrategia de pruebas
Validación por ejecución real del pipeline sobre una PR de prueba (formalizada como gate en T21).

## Validación manual
Abrir una PR con un cambio trivial y observar en la interfaz de GitHub que los checks de `lint`/`typecheck`/`build` aparecen y pasan.

## Rollback
Eliminar el archivo de workflow — el repositorio vuelve a no tener CI, sin impacto en el código de aplicación.

## Artefactos esperados
`.github/workflows/ci.yml` funcional con jobs `lint`/`typecheck`/`build` (y `test` preparado para T20).

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T19; §2, depende de T07 y T18)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.3.1)
- Arquitectura: `docs/architecture/00-principios.md` (principio 1, monorepo modular)
