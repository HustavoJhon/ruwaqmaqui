# T21 · Gate — verificar el pipeline con PR válida y PR rota

## Estado (2026-12-13): aprobada, 3/3 AC con ejecución real

Sesión [028](../../development/sessions/2026-12-13-session-028.md).

**Protección temporal de `dev`.**
- **Antes:** `dev` y `main` respondían `Branch not protected`; 0 *rulesets*.
- **Durante la prueba:** en `dev`, checks obligatorios `lint`, `typecheck`, `build` y `test` (app 15368), `enforce_admins: true` (`enforcement_level: everyone`), sin *force push* ni borrado. `main` no se tocó.
- **Después:** protección eliminada; `dev` vuelve a `Branch not protected`.

**AC3, demostrado.** PR #5 (`t21-merge-attempt` → `dev`, `3f9cd85`), con un test nuevo que falla a propósito (`packages/core/src/t21-gate.test.ts`):
- **CI.** Ejecución `49208215773`: `lint`, `typecheck` y `build` en verde; `test` en rojo con `(fail) T21 gate fails on purpose` y `Failed: @ruwaqmaqui/core#test`.
- **Estado de la PR.** `mergeStateStatus: BLOCKED`, `test` obligatorio en `FAILURE`, `viewerCanMergeAsAdmin: false`.
- **Intento con la CLI.** `gh pr merge 5 --merge`, sin `--admin`, se negó: `the base branch policy prohibits the merge`. Esa negativa es de la CLI, a partir del estado de la PR.
- **Intento en el servidor.** El responsable de producto ejecutó `gh api -X PUT repos/HustavoJhon/ruwaqmaqui/pulls/5/merge -f merge_method=merge` con su cuenta, que es administradora, sin *bypass*. GitHub respondió **HTTP 405** con `Required status check "test" is failing.`
- **Resultado.** La PR quedó `OPEN` y sin fusionar, y `dev` siguió en `dcd0436`. Después se cerró sin fusionar.

Ninguno de los dos intentos usó privilegios de administrador, y `enforce_admins` estaba activo. AC1 y AC2 se demostraron con las PRs #2 y #3 (ver más abajo); la PR #5 confirma de nuevo el AC2.

### Registro anterior: 2/3 AC, pendiente de un intento real de fusión

Ejecutada en la sesión [027](../../development/sessions/2026-12-13-session-027.md).

**Protección temporal de `dev`.** Antes de la prueba, ni `dev` ni `main` tenían protección (`Branch not protected`) ni *rulesets*. Se configuró en `dev`:
- checks obligatorios `lint`, `typecheck`, `build` y `test`, de GitHub Actions (`app_id` 15368);
- `enforce_admins: true` (comprobado: `enforcement_level: everyone`);
- sin *force push* ni borrado.

`main` no se tocó. Al terminar se eliminó la protección y `dev` volvió a su estado original, `Branch not protected`.

- **AC1, demostrado.** PR #2 (`t21-valid-core` → `dev`, `f3f15d5`): cambio trivial en `packages/core`. Ejecución `49206681201`: `lint`, `typecheck`, `build` y `test` en verde; la PR quedó fusionable (`MERGEABLE`). Se cerró sin fusionar.
- **AC2, demostrado.** PR #3 (`t21-broken-test` → `dev`, `a97b1ed`): `packages/core/src/t21-broken.test.ts` falla a propósito. Ejecución `49206820821`:
  - `lint`, `typecheck` y `build` en verde;
  - `test` en rojo: `(fail) T21 gate > fails on purpose`, 16 pass / 1 fail, `Failed: @ruwaqmaqui/core#test`;
  - la PR quedó `mergeStateStatus: BLOCKED` (`mergeable_state: blocked`), con `test` marcado como obligatorio.
- **AC3, pendiente.** La consulta GraphQL de la PR #3 devolvió `viewerCanMergeAsAdmin: false` para la cuenta propietaria (administradora), y `enforce_admins` estaba activo. **No se hizo ningún intento real de fusión**, que es lo que pide el AC: el permiso para lanzarlo se denegó en la sesión, y el responsable de producto decidió dejar el criterio pendiente. La PR #3 se cerró sin fusionar.

Ramas temporales eliminadas; en `dev` no queda ningún test roto.

Para repetir el AC3 hace falta, de nuevo: protección temporal en `dev`, una PR con un test roto, el intento de fusión (por ejemplo `gh pr merge <n> --merge`) con su rechazo registrado, y después cerrar la PR y restaurar `dev`.

## Objetivo
Confirmar, con dos pruebas reales (una PR trivial que debe pasar, una PR con un test roto a propósito que debe bloquear el merge), que el pipeline de CI configurado en T19-T20 funciona como control de calidad real, no solo como configuración presente.

## Contexto
Cuarto gate del Implementation Plan, con el mismo espíritu que T07 y T10: una configuración de CI nunca probada contra un fallo real es indistinguible de una configuración rota hasta que alguien lo descubre de la peor manera — con código roto ya en `main`.

## Justificación
Riesgo señalado explícitamente en el Implementation Plan (§3): "el pipeline de CI se declara listo sin haberse probado con un fallo real, dando falsa confianza". Este gate existe únicamente para eliminar esa posibilidad antes de cerrar el Bloque 3.

## Entradas
- Workflow completo de T19-T20.

## Salidas esperadas
- Confirmación positiva de que una PR con un cambio válido pasa todos los checks y puede mergearse.
- Confirmación positiva de que una PR con un test roto a propósito queda bloqueada visiblemente, sin posibilidad de merge sin intervención manual explícita (forzar el merge, si la configuración de protección de rama lo permitiera, no cuenta como "pasar" el gate).

## Dependencias
- T20 completada.

## Archivos que probablemente serán creados o modificados
Ninguno de forma permanente — se abre una PR de prueba con un cambio deliberadamente roto, se confirma el bloqueo, y se cierra sin mergear.

## Riesgos específicos
- Dar este gate por válido solo con la PR exitosa, sin probar también el caso de fallo — ambos casos son obligatorios, igual que en T10, porque un pipeline que siempre pasa (incluso con errores reales) es tan inútil como no tener pipeline.

## Acceptance Criteria
- [x] Given una PR con un cambio trivial y válido, when el pipeline corre, then todos los checks (`lint`, `typecheck`, `test`, `build`) pasan en verde.
- [x] Given una PR con un test roto a propósito, when el pipeline corre, then el check `test` falla visiblemente y el estado general de la PR queda bloqueado para merge.
- [x] Given la configuración de protección de rama del repositorio (si ya existe o se configura como parte de esta verificación), when se intenta mergear la PR rota, then GitHub lo impide sin aprobación manual explícita de excepción.

## Definition of Done
- Ambas PRs de prueba ejecutadas y su resultado documentado como parte del cierre de esta tarea.

## Estrategia de pruebas
Prueba end-to-end del propio sistema de CI/CD — no es una prueba de la aplicación, es una prueba del pipeline en sí mismo.

## Validación manual
1. Crear una rama con un cambio trivial válido, abrir PR, confirmar checks en verde.
2. Crear una segunda rama con un test roto a propósito, abrir PR, confirmar checks en rojo y merge bloqueado.
3. Cerrar ambas PRs de prueba sin mergear la rota; la válida puede mergearse o descartarse según convenga al estado real del repositorio.

## Rollback
No aplica — si el gate falla, se vuelve a T19/T20 para corregir la configuración del pipeline, no se elimina nada de esta tarea en sí.

## Artefactos esperados
Ninguno permanente — el artefacto es la confirmación verificada de que el pipeline de CI bloquea código roto y permite código válido.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T21; §3, riesgo de pipeline no probado)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.3.1)
- Arquitectura: `docs/architecture/08-testing/estrategia-por-modulo.md`
