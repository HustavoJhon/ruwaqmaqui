# T05 · Migrar el código fuente existente a su ubicación destino

## Objetivo
Reubicar mecánicamente el código actual (`src/server/index.ts` → `apps/api`; `src/client`, `src/routes` → `apps/web`; `src/server/db`, `src/server/auth` → `packages/db`, `packages/auth`) sin refactorizar lógica ni cambiar comportamiento.

## Contexto
Ubicaciones actuales y destino:

| Origen | Destino | Nota |
|---|---|---|
| `src/server/index.ts` | `apps/api/src/main.ts` (o equivalente) | Entry point del servidor Hono |
| `src/server/auth.ts` | `packages/auth/src/` | Configuración de Better Auth — se reubica como base del futuro puerto de autenticación (EPIC-02 la convertirá en el módulo `identity` real; aquí solo se mueve el archivo) |
| `src/server/db/index.ts`, `src/server/db/schema.ts` | `packages/db/src/` | Conexión y esquema Drizzle |
| `src/client/main.tsx` | `apps/web/src/` | Bootstrap de React |
| `src/routes/*.tsx`, `src/routeTree.gen.ts` | `apps/web/src/routes/` | Rutas TanStack Router |
| `src/style.css`, `src/vite-env.d.ts` | `apps/web/src/` | — |
| `index.html` (raíz) | `apps/web/index.html` | — |

## Justificación
Es el movimiento mecánico que hace real la topología creada en T04 — sin él, `apps/`, `modules/`, `packages/` son cáscaras vacías y el proyecto sigue funcionando (o no) desde `src/`. El alcance de EPIC-01 es solo mover, no reescribir: convertir `src/server/auth.ts` en el módulo `identity` completo (con capas domain/application/infrastructure/presentation) es trabajo de EPIC-02, fuera de este plan.

## Entradas
- Código fuente actual en `src/` (íntegro, sin tocar hasta este punto).
- Estructura de destino creada en T04.

## Salidas esperadas
- Todo el código de `src/` reubicado en su destino, sin cambios de lógica.
- `src/` queda vacío o eliminado al final de esta tarea.

## Dependencias
- T04 completada.

## Archivos que probablemente serán creados o modificados
- Todos los archivos listados en la tabla de "Contexto" (movidos, no reescritos).
- Posibles ajustes triviales de rutas de import relativas rotas por el movimiento (los ajustes de alias/tsconfig más profundos son T06, no esta tarea).

## Riesgos específicos
- Mover `src/server/auth.ts` y `src/server/db/*` a paquetes separados (`packages/auth`, `packages/db`) sin ajustar sus imports cruzados puede dejar el código roto hasta T06 — aceptable temporalmente dentro de esta misma tarea, pero **no debe cerrarse T05 sin que compile**, aunque el ajuste fino de alias sea formalmente T06.
- Confundir el alcance: no extraer lógica de dominio ni crear las capas `domain/application/infrastructure/presentation` de ningún módulo todavía — eso corresponde a EPIC-02 y siguientes, no a T05.

## Acceptance Criteria
- [ ] Given el código reubicado, when se inspecciona `src/`, then está vacío o eliminado.
- [ ] Given `apps/api`, when se abre su entry point, then contiene el código de `src/server/index.ts` sin alteración de lógica (mismos endpoints, mismo comportamiento).
- [ ] Given `packages/db` y `packages/auth`, when se inspeccionan, then contienen respectivamente el código de conexión/esquema y de configuración de Better Auth, tal cual existían antes de moverse.
- [ ] Given `apps/web`, when se inspecciona, then contiene el cliente React, las rutas y los estilos, tal cual existían antes de moverse.

## Definition of Done
- Ningún archivo de lógica permanece en la vieja ubicación `src/`.
- El código compila (aunque imports finos se completen en T06) sin haber alterado ninguna regla de negocio ni comportamiento existente.

## Estrategia de pruebas
No aplica prueba automatizada nueva — esta tarea no cambia comportamiento, solo ubicación. La validación es de compilación/estructura, no de lógica.

## Validación manual
Diff manual (`git diff --stat`) confirmando que los archivos movidos son idénticos en contenido a su versión original, salvo por su ruta.

## Rollback
Revertir el movimiento (mover los archivos de vuelta a `src/`) — dado que no hay reescritura de lógica, el rollback es puramente de ubicación de archivos.

## Artefactos esperados
Código fuente existente completamente reubicado en `apps/api`, `apps/web`, `packages/db`, `packages/auth`, sin cambios de comportamiento.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T05)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`
