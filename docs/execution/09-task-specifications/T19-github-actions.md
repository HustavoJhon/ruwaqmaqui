# T19 · Crear el workflow de GitHub Actions

## Estado (2026-12-13): aprobada, 2/2 AC con ejecución real

Sesión [028](../../development/sessions/2026-12-13-session-028.md).

**Por qué `lint` recorría todo el repositorio.** Ningún workspace definía un script `lint`: la tarea `lint` de `turbo.json` no tenía nada que ejecutar, y el job llamaba a `bun run lint`, un solo `oxlint` sobre el repositorio entero.

**Cambio** (commits `7591405`, `533bbe9`, `53f7a60`, `dcd0436`):
- Cada uno de los 25 workspaces define `lint`: `oxlint -c ../../oxlint.json --deny-warnings --no-error-on-unmatched-pattern .`, con la misma configuración y las mismas 97 reglas. El último flag evita el fallo en `apps/site`, que aún no tiene código.
- `//#lint:root` (`bun run lint:root`) analiza los archivos fuera de los workspaces: `drizzle.config.ts` y `commitlint.config.js`.
- `oxlint.json`:
  - es dependencia global de Turbo, así que si cambia se analiza todo;
  - su `ignorePatterns` pasa a `**/routeTree.gen.ts`, porque la ruta relativa a la raíz no se aplicaba al analizar desde `apps/web`.
- La tarea `lint` ya no depende de `^lint`: analizar un paquete no requiere analizar sus dependencias.
- **Job `lint`:**
  - comprueba que todos los workspaces definen `lint`, para que un paquete nuevo no quede fuera sin avisar;
  - ejecuta `turbo run lint lint:root --affected`;
  - ejecuta el lint completo si cambian `package.json` o `bun.lock` de la raíz (por ejemplo, al actualizar Oxlint), o si la base no es válida.
- `bun run lint` (una pasada) y el `pre-commit` no cambian.

**Cobertura y escenarios**, verificados en local:
- **Archivos:** los paquetes más la raíz suman 52 archivos, los mismos que `bun run lint`.
- **Mutaciones:** un `debugger` en `packages/core`, `apps/web`, `modules/catalog`, `drizzle.config.ts` o `commitlint.config.js` hace fallar su tarea. En `routeTree.gen.ts` sigue ignorado.
- **`--affected`:**
  - `core` → `core#lint`;
  - `db` → `db`, `auth` y `api`;
  - raíz, documentación o workflow → `//#lint:root`;
  - `oxlint.json` → 26 tareas;
  - `package.json` de la raíz o base inválida → lint completo.

**AC2, demostrado en GitHub.** PR de prueba #4 (`t19-affected-core` → `dev`, `af13e1d`): un cambio de comentario en `packages/core/src/id.ts`. Ejecución `49208199371`, `success`. Los cuatro jobs procesaron solo `@ruwaqmaqui/core`:

| Job | En alcance | Tareas | Duración |
|---|---|---|---|
| `lint` | `@ruwaqmaqui/core` | 1/1 | 10 s |
| `typecheck` | `@ruwaqmaqui/core` | 1/1 | 18 s |
| `build` | `@ruwaqmaqui/core` | 0 (core no tiene `build`) | 19 s |
| `test` | `@ruwaqmaqui/core` | 1/1 | 21 s |

En la PR #1, con `package.json` cambiado frente a `main`, el job `lint` ejecutó el lint completo en 26 paquetes (`49208041242`), como corresponde. La PR #4 se cerró sin fusionar.

**AC1:** demostrado en la ejecución `49205117500` (ver más abajo).

### Registro anterior: AC1 demostrado; AC2 demostrado para `typecheck`, `build` y `test`, no para `lint`

PR de prueba #2 (`t21-valid-core` → `dev`, commit `f3f15d5`): un cambio de una línea en un comentario de `packages/core/src/id.ts`. Ejecución `49206681201` (`pull_request`, `success`). Sesión [027](../../development/sessions/2026-12-13-session-027.md). La PR se cerró sin fusionar.

Con `TURBO_SCM_BASE` = `049e6b9` (la base de la PR):

| Job | Paquetes en alcance | Tareas | Duración (PR #1, monorepo completo) |
|---|---|---|---|
| `typecheck` | `@ruwaqmaqui/core` | 1/1 | 13 s (23 s) |
| `build` | `@ruwaqmaqui/core` | 0 (core no tiene `build`) | 10 s (18 s) |
| `test` | `@ruwaqmaqui/core` | 1/1, 16 pruebas | 20 s (23 s) |
| `lint` | todo el repositorio | `oxlint` de la raíz | 11 s (16 s) |

Ningún paquete depende de `@ruwaqmaqui/core`, así que «el paquete y sus dependientes» es solo `core`. En la PR #1 se procesaron 26 paquetes.

**AC2 no se marca:** su texto pide que el alcance de las tareas refleje solo el paquete afectado, y `lint` sigue recorriendo todo el repositorio. Para cerrarlo hay que decidir entre limitar `lint` a lo afectado o aceptar la excepción de forma explícita. T19 **no está aprobada**.

### Registro anterior: AC1 demostrado en GitHub Actions; AC2 pendiente

Primera ejecución real: `49205117500` del workflow `CI` (evento `pull_request`, PR #1 `dev → main` en borrador, commit `91d54b3`, resultado `success`). Sesión [026](../../development/sessions/2026-12-13-session-026.md).

- **AC1, demostrado.** La PR muestra cuatro checks independientes, todos en verde: `lint` (16 s), `typecheck` (23 s), `build` (18 s) y `test` (23 s). No hubo avisos ni errores de sintaxis, permisos o configuración, y `bun install --frozen-lockfile` aplicó el parche.
- **AC2, pendiente.** La PR compara contra `main` (`78b3402`), que está muy por detrás de `dev`. El cambio abarca casi todo el monorepo, así que `--affected` procesó todos los paquetes, como corresponde (`Running test in 26 packages`). Falta una PR cuyo diff toque un solo paquete, por ejemplo `packages/core`, y comprobar en su log que solo se procesan ese paquete y sus dependientes. El comportamiento solo está verificado en local (ver más abajo).
- **Lint recorre todo el repositorio.** `bun run lint` (Oxlint con la configuración única de la raíz) no se filtra por paquetes. Hoy tarda menos de un segundo, pero AC2 no se cumple para `lint`. Cambiarlo exige una decisión aparte; no se ha modificado.

T19 **no está cerrada**: queda abierta hasta demostrar AC2 en GitHub.

### Registro anterior: implementada, pendiente de una ejecución real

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
- [x] Given un Pull Request abierto, when el workflow se dispara, then ejecuta `lint`, `typecheck` y `build` como checks individuales visibles en la interfaz de GitHub.
- [x] Given un cambio que solo afecta a un paquete (ej. `packages/core`), when el workflow corre, then el tiempo de ejecución y el alcance de las tareas reflejan que solo se procesó ese paquete y sus dependientes, no el monorepo completo.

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
