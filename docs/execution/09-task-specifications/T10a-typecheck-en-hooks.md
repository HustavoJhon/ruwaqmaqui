# T10a · Añadir typecheck a los hooks de Git (requisito de US-01.1.2 sin tarea asignada)

> **Estado de la especificación: Aprobada** por el product owner el 2026-12-05, **opción A** (`pre-commit`). Propuesta en la sesión 011 (`2026-12-05-session-011.md`, gate T10) y ejecutada en la [sesión 012](../../development/sessions/2026-12-05-session-012.md). El estado de ejecución solo se lleva en [`PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md).

## Objetivo

Cubrir la parte de US-01.1.2 que ninguna tarea asigna hoy: que los hooks de Git ejecuten el typecheck.

## Contexto

- **US-01.1.2** (`docs/execution/02-epicas/EPIC-01-infraestructura-base.md`) dice: _"quiero hooks de pre-commit con lint, format y typecheck"_. Sus criterios de aceptación solo verifican Oxlint y Commitlint.
- **T08–T10** implementan y verifican lint (Oxlint), formato (Oxfmt) y Commitlint. **Ninguna incluye typecheck**: T09 no lo menciona y T10 no lo verifica.
- El typecheck sí está previsto en **CI** (T19, T21), pero eso no cubre el ciclo local que describe la historia.
- `tsc` no puede comprobar archivos sueltos con la configuración del proyecto, así que un typecheck en hook recorre los paquetes completos (`bun run typecheck` = `tsc --noEmit && turbo run typecheck`).
- Coste medido el 2026-12-05: unos **3,6 s** sin caché de Turborepo (`turbo run typecheck --force`) y unos **0,7 s** el `tsc` raíz. Con la caché de Turborepo, los paquetes sin cambios no se recomprueban.

## Opciones

| Opción | Dónde        | A favor                                     | En contra                                                                     |
| ------ | ------------ | ------------------------------------------- | ----------------------------------------------------------------------------- |
| A      | `pre-commit` | Literal a US-01.1.2                         | Añade segundos a cada commit; comprueba también cambios que no están en stage |
| B      | `pre-push`   | Commits rápidos; bloquea antes de compartir | Se aparta del texto de US-01.1.2 (dice "pre-commit")                          |
| C      | Solo en CI   | Sin coste local                             | No cumple US-01.1.2; habría que enmendar la historia                          |

**Recomendación:** opción A, con `bun run typecheck` después de lint-staged, porque es lo que pide la historia y su coste es de segundos. Si en el uso real resulta molesta, pasar a B mediante una enmienda explícita de US-01.1.2.

## Notas de ejecución (sesión 012)

- El hook usa `bun run typecheck --force`: la caché de Turborepo no se invalida al cambiar `packages/config/tsconfig.base.json` y daba un falso exit 0. La corrección de fondo en `turbo.json` queda como tarea aparte.
- Límite aceptado de la opción A: el typecheck revisa el árbol de trabajo, no solo el stage. Un error en stage corregido solo fuera del stage se commitea, y un error fuera del stage bloquea el commit.
- Coste medido: unos +4,3 s por commit (de ~0,5 s a ~4,8 s).

## Dependencias

- T10 cerrada (hooks verificados).

## Fuera de alcance

- Tests en hooks.
- Cambios en lint-staged o Commitlint.
- Ampliar lint-staged a `.md`/`.json` (Q-006).

## Archivos que probablemente serán modificados

- `.husky/pre-commit` (A) o `.husky/pre-push` nuevo (B).
- `docs/implementation/RUNBOOKS/local-development.md` (sección de hooks).

## Acceptance Criteria (para la opción A; se ajustan si se elige otra)

- [ ] Given un archivo TS en stage con un error de tipos (y sin violaciones de Oxlint), when se intenta commitear, then el commit se rechaza mostrando el error de `tsc`.
- [ ] Given un cambio válido, when se commitea, then el hook completa y el commit se crea.
- [ ] Given `HUSKY=0`, then el typecheck se omite como el resto de hooks.

## Validación manual

En un clon aislado: un error de tipos deliberado (por ejemplo, `const n: number = "x"`) → commit bloqueado; corregirlo → commit creado.

## Rollback

Quitar la línea del hook.

## Referencias cruzadas

- `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.2)
- [`T09-lint-staged-commitlint.md`](T09-lint-staged-commitlint.md), [`T10-gate-precommit.md`](T10-gate-precommit.md)
- `docs/execution/09-task-specifications/T19-github-actions.md` (typecheck en CI)
