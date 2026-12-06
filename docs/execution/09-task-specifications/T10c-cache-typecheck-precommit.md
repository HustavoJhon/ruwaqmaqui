# T10c · Usar la caché de Turborepo en el typecheck del `pre-commit`

> **Estado de la especificación: Aprobada** por el product owner el 2026-12-05 (instrucción directa, tras T10b). Ejecutada en la sesión 014 (`2026-12-05-session-014.md`). El estado de ejecución solo se lleva en [`PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md).

## Objetivo

Quitar `--force` del typecheck del hook `pre-commit` (T10a), siempre que una auditoría y las pruebas demuestren que la caché de Turborepo detecta todos los cambios relevantes y no produce falsos positivos.

## Auditoría de las claves de caché (`turbo run typecheck --dry=json`, comprobada con pruebas)

| Entrada que afecta al typecheck                                 | ¿En la clave? | Cómo                                                                              |
| --------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------------- |
| `packages/config/tsconfig.base.json`                            | Sí            | `globalDependencies` (T10b)                                                       |
| `tsconfig.json`, `package.json` y fuentes de cada paquete       | Sí            | Archivos del paquete, versionados **y sin seguimiento** no ignorados              |
| Paquetes internos de los que se depende (`db` → `auth` → `api`) | Sí            | `dependsOn: ["^typecheck"]`: el hash del dependiente incluye el de su dependencia |
| Versiones de dependencias externas                              | Sí            | Hash del lockfile (`bun.lock`), global y por paquete                              |
| `turbo.json`                                                    | Sí            | Turborepo lo incluye siempre                                                      |
| Variables de entorno                                            | No aplica     | `tsc` no las lee; `env` y `passThroughEnv` vacíos para `typecheck`                |
| Raíz del monorepo (`tsconfig.json` raíz)                        | No aplica     | `tsc --noEmit` de la raíz se ejecuta siempre fuera de Turborepo                   |
| Imports fuera del paquete por ruta relativa                     | No hay        | Ningún `from "../../…"`; los `include` de cada `tsconfig` no salen del paquete    |

No se encontró otro motivo para mantener `--force`.

## Decisión

`.husky/pre-commit`: `bun run typecheck --force` → `bun run typecheck`. Orden, alcance de lint-staged y criterios de T10a sin cambios.

## Riesgos residuales (documentados, no corregidos)

- **R1 · Contenido de `node_modules`:** Turborepo hashea el lockfile, no `node_modules`. Una instalación desincronizada con `bun.lock` o una edición manual en `node_modules` no invalida la caché. Mitigación: `bun install` tras cambiar de rama; CI (T19) instala desde cero.
- **R2 · `packages/config/index.ts` y futuros archivos de `packages/config`:** hoy nadie los importa, así que no afectan al typecheck. Cuando T17 añada el esquema Zod y algún paquete lo importe, habrá que declarar la dependencia `@ruwaqmaqui/config` (validando la tabla de dependencias permitidas) o ampliar `globalDependencies`.
- **K1/K2 de T10a se mantienen:** el typecheck revisa el árbol de trabajo, no solo el stage.

## Fuera de alcance

T11, T12, T19, Q-006, Vitest frente a `bun test`, Dockerfile, Q-002 y ADR-0006.

## Acceptance Criteria

- [x] Segunda ejecución sin cambios: `4 cached, 4 total`.
- [x] `tsconfig.base.json` roto: la caché se invalida y el typecheck falla; al restaurar vuelve a pasar.
- [x] Otro archivo de configuración relevante (`apps/api/tsconfig.json`, `package.json` de un paquete, `bun.lock`) invalida la caché de lo que corresponde.
- [x] Error de tipos en código: el `pre-commit` bloquea el commit, desde la raíz y desde un subdirectorio, conservando stage, cambios sin stage y archivos nuevos.
- [x] Commit válido: lint, formato y typecheck completos.
- [x] `HUSKY=0` omite el hook.
- [x] Sin falsos positivos frente a T10a en ningún caso probado.

## Rollback

Volver a añadir `--force` en la última línea de `.husky/pre-commit`.

## Referencias cruzadas

- [`T10a-typecheck-en-hooks.md`](T10a-typecheck-en-hooks.md)
- [`T10b-cache-turbo-tsconfig-base.md`](T10b-cache-turbo-tsconfig-base.md)
