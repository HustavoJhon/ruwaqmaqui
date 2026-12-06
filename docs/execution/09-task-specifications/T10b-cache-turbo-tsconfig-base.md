# T10b · Invalidar la caché de Turborepo cuando cambia `tsconfig.base.json`

> **Estado de la especificación: Aprobada** por el product owner el 2026-12-05 (instrucción directa; el hallazgo viene de T10a, sesión 012). Ejecutada en la sesión 013 (`2026-12-05-session-013.md`). El estado de ejecución solo se lleva en [`PROGRESS_TRACKER.md`](../../development/PROGRESS_TRACKER.md).

## Objetivo

Que un cambio en `packages/config/tsconfig.base.json` invalide la caché de las tareas de Turborepo (en especial `typecheck`), para que `turbo run typecheck` sin `--force` detecte los errores que provoca.

## Contexto

- `apps/web`, `apps/api`, `packages/db` y `packages/auth` extienden `packages/config/tsconfig.base.json` mediante una **ruta relativa** en `extends`. Ninguno declara `@ruwaqmaqui/config` como dependencia, y `turbo.json` no tenía `globalDependencies` ni `inputs`.
- Turborepo calcula el hash de cada tarea con los archivos del propio paquete y los de sus dependencias declaradas, así que la base quedaba **fuera de la clave de caché**.
- En T10a (sesión 012): con la caché llena y la base rota, `turbo run typecheck` daba `4 cached, 4 total`, exit 0. El hook de T10a lo evita con `--force`, pero `bun run typecheck` a mano y la futura CI (T19) seguían expuestos.

## Decisión

`globalDependencies: ["packages/config/tsconfig.base.json"]` en `turbo.json`.

| Alternativa                                                                     | Resultado en la prueba | Motivo de la elección                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. `globalDependencies`** (elegida)                                           | Invalida               | Una línea. No cambia el grafo de dependencias entre paquetes. Cubre automáticamente cualquier paquete que extienda la base, incluidos los futuros. Invalidar también `build` y `test` es correcto: Vite y Bun leen ese mismo `tsconfig`                                   |
| B. `devDependencies: { "@ruwaqmaqui/config": "workspace:*" }` en los 4 paquetes | Invalida               | Añade aristas al grafo que no figuran en la tabla default-deny de `docs/architecture/03-dependencias/dependencias-permitidas.md`, lo que requeriría validación arquitectónica. Toca 4 `package.json` y `bun.lock`. Cada paquete nuevo tendría que acordarse de declararla |
| `--force` permanente o desactivar la caché                                      | —                      | Excluidas por la instrucción                                                                                                                                                                                                                                              |

## Fuera de alcance

- El hook de T10a (sigue con `--force`; quitarlo es una decisión aparte).
- T11, T12, T19 y cualquier otra discrepancia.

## Acceptance Criteria

- [x] Con la caché generada y `tsconfig.base.json` modificado para provocar un error real de tipos, `turbo run typecheck` **sin `--force`** invalida la caché y falla con el error.
- [x] Al restaurar el archivo, el typecheck vuelve a pasar.
- [x] Una segunda ejecución válida reutiliza la caché (`cache hit`).
- [x] No quedan cambios temporales ni archivos alterados.

## Rollback

Quitar la clave `globalDependencies` de `turbo.json`.

## Referencias cruzadas

- [`T10a-typecheck-en-hooks.md`](T10a-typecheck-en-hooks.md)
- `docs/architecture/01-repositorio/estructura-fisica.md` (`packages/config` → tsconfig base)
