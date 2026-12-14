# T19 · Crear el workflow de GitHub Actions

## Estado (2026-12-13): implementada, pendiente de una ejecución real

Implementada en la [sesión 025](../../development/sessions/2026-12-13-session-025.md). Sin push todavía, el workflow **no se ha ejecutado en GitHub Actions**, así que los AC, que piden verlo en la interfaz de GitHub, siguen sin marcar.

`.github/workflows/ci.yml`:
- **Eventos:** `pull_request` (cualquier rama base) y `push` a `main`.
- **Jobs**, visibles como checks: `lint`, `typecheck` y `build`, más `test`, con su servicio PostgreSQL preparado para T20.
- **Permisos:** `contents: read`, sin secretos, sin `continue-on-error` y `persist-credentials: false`.
- **Concurrencia:** una ejecución por PR o rama; la anterior se cancela.
- **Acciones fijadas por SHA:** `actions/checkout` v7.0.1 (`3d3c42e5…`) y `oven-sh/setup-bun` v2.2.0 (`0c5077e5…`). Bun se toma de `packageManager` (1.3.14).
- **Instalación:** `bun install --frozen-lockfile`, que aplica el parche de drizzle-kit.
- **Afectados:** `turbo run <tarea> --affected`, con `TURBO_SCM_BASE` igual a la base de la PR o, en un push, a `github.event.before`. Comprobado en local con rangos reales: un cambio solo en `packages/core` procesa solo `core#typecheck` y `core#test`; solo documentación, nada; `turbo.json`, todo; base inválida (primer push), todo, con un aviso.
- **Lint:** Oxlint recorre todo el repositorio. Su configuración es única y ningún paquete define una tarea `lint`, así que el AC2 se cumple para `typecheck`, `build` y `test`, pero no para `lint`, que tarda menos de un segundo.

Validación local:
- YAML válido; comprobados eventos, permisos, SHAs, expresiones y referencias.
- En un clon limpio, con Bun 1.3.14:
  - `bun install --frozen-lockfile` aplica el parche;
  - `lint`, `tsc` de la raíz, `typecheck` (6/6) y `build` (1/1) pasan.
- Job `test`, ejecutado con la misma imagen, las mismas opciones de healthcheck y el texto exacto de sus pasos `run`:
  - el servicio queda sano y la contraseña de arranque queda invalidada (`password authentication failed`);
  - `db:migrate` termina con exit 0;
  - con `CI=true`, 168 pruebas pasan y 0 se omiten;
  - la contraseña rotada solo aparece en la orden `::add-mask::`, que el runner no muestra.
- No se pudo ejecutar `actionlint`: se denegó el permiso para descargar y ejecutar su imagen.

Pendiente: abrir una PR de prueba y ver los checks en GitHub. Corresponde al gate T21 y requiere push.

Commits: `d8fa7a6`, `c4410e1`.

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
