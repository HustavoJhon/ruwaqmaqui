# T06 · Ajustar configuración de resolución de imports tras la reubicación

## Objetivo
Ajustar `tsconfig.json`, `vite.config.ts` y los `package.json` de cada paquete afectado para que los imports y el alias `@/` sigan resolviendo correctamente después del movimiento de código de T05.

## Contexto
El `tsconfig.json` actual define `"paths": { "@/*": ["./src/*"] }` y `vite.config.ts` define un alias equivalente (`"@": path.resolve(__dirname, "src")`). Tras T05, `src/` ya no es la ubicación del código — cada paquete de workspace (`apps/web`, `apps/api`, `packages/db`, `packages/auth`) tiene su propio código y, potencialmente, su propio `tsconfig.json` que extiende una configuración base compartida.

## Justificación
Sin este ajuste, T07 (el gate de `dev`/`build`) fallará con errores de módulo no encontrado — es la tarea que hace que la reubicación mecánica de T05 vuelva a compilar.

## Entradas
- `tsconfig.json` raíz actual (con `paths` y `bun-types`).
- `vite.config.ts` actual (con alias y proxy `/api`).
- La nueva ubicación de cada pieza de código, definida en T05.

## Salidas esperadas
- Un `tsconfig.json` base compartido (posiblemente en `packages/config`, según `docs/architecture/01-repositorio/estructura-fisica.md`) extendido por cada paquete, con alias ajustados a su propia raíz.
- `vite.config.ts` de `apps/web` con el alias y el proxy `/api` funcionando contra `apps/api`.

## Dependencias
- T05 completada.

## Archivos que probablemente serán creados o modificados
- `tsconfig.json` raíz y/o `packages/config/tsconfig.base.json` (nuevo)
- `tsconfig.json` de cada paquete afectado (`apps/web`, `apps/api`, `packages/db`, `packages/auth`)
- `vite.config.ts` (reubicado a `apps/web/`, con alias ajustado)

## Riesgos específicos
- Un alias mal ajustado puede compilar "por accidente" apuntando a la ubicación vieja si algún resto de `src/` no se eliminó completamente en T05 — verificar explícitamente que `src/` ya no existe antes de dar esta tarea por cerrada.
- El proxy de Vite (`/api` → `http://localhost:3000`) debe seguir apuntando al puerto real de `apps/api` tras la reubicación — no asumir que sigue siendo el mismo sin confirmarlo.

## Acceptance Criteria
- [ ] Given el código reubicado y la configuración ajustada, when se importa algo con el alias `@/` desde `apps/web`, then resuelve correctamente a la nueva ubicación dentro de `apps/web/src`.
- [ ] Given `apps/api` corriendo en su puerto, when `apps/web` hace una petición a `/api/**` en desarrollo, then el proxy de Vite la enruta correctamente.
- [ ] Given `bun run typecheck` ejecutado desde la raíz (vía Turborepo), then no reporta errores de módulo no encontrado en ningún paquete.

## Definition of Done
- Ningún paquete tiene un import roto o un alias apuntando a una ruta inexistente.
- `bunx turbo run typecheck` pasa en todos los paquetes migrados.

## Estrategia de pruebas
No aplica prueba automatizada nueva — validación por compilación (`typecheck`) y por el gate funcional de T07.

## Validación manual
`bunx turbo run typecheck` desde la raíz; inspección visual de que ningún error menciona `src/` (ubicación ya eliminada).

## Rollback
Revertir los archivos de configuración modificados a su versión previa a esta tarea; combinado con el rollback de T05, el repositorio vuelve a su estado anterior a la reorganización.

## Artefactos esperados
`tsconfig.json` base y por paquete, y `vite.config.ts` de `apps/web`, todos con resolución de módulos correcta.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T06)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`
