# T03 · Configurar workspaces de Bun en `package.json` raíz

## Objetivo
Convertir `package.json` raíz en manifiesto de workspace de Bun, declarando `workspaces` apuntando a `apps/*`, `modules/*` y `packages/*`.

## Contexto
El `package.json` raíz actual concentra todas las dependencias del proyecto (React, Hono, Drizzle, Better Auth, etc.) en un único nivel plano. Bun soporta workspaces de forma nativa (campo `workspaces` en `package.json`, sin herramienta adicional).

## Justificación
Sin esta configuración, Turborepo (T02) no tiene múltiples paquetes que orquestar y T04 no puede crear paquetes de workspace reales — solo carpetas sueltas. Es el paso que convierte "una carpeta con subcarpetas" en "un monorepo".

## Entradas
- `package.json` raíz (post-T02).
- La lista de paquetes destino definida en `docs/architecture/01-repositorio/estructura-fisica.md`.

## Salidas esperadas
- `package.json` raíz con `"workspaces": ["apps/*", "modules/*", "packages/*"]`.
- Confirmación de que `bun install` reconoce el modo workspace (aunque `apps/`, `modules/`, `packages/` aún no existan hasta T04 — Bun no debe fallar por carpetas vacías o inexistentes en este punto intermedio).

## Dependencias
- T02 completada.

## Archivos que probablemente serán creados o modificados
- `package.json` raíz (añade campo `workspaces`)
- `bun.lock` (puede regenerarse en modo workspace)

## Riesgos específicos
- Declarar `workspaces` antes de que existan las carpetas destino (T04 es la siguiente tarea) puede hacer que `bun install` no tenga nada que resolver todavía — comportamiento esperado, no un error, pero debe verificarse explícitamente para no confundirlo con una mala configuración.

## Acceptance Criteria
- [ ] Given `package.json` raíz con el campo `workspaces` añadido, when se ejecuta `bun install`, then no produce errores, incluso sin que `apps/`, `modules/`, `packages/` contengan paquetes todavía.
- [ ] Given la configuración de workspaces, when se crea un paquete de prueba temporal en `packages/` (solo para validar, luego eliminado), then `bun install` lo detecta como parte del workspace.

## Definition of Done
- `package.json` raíz declara correctamente los tres patrones de workspace.
- `bun install` corre sin error sobre el estado resultante.

## Estrategia de pruebas
Prueba manual con un paquete de workspace de humo (crear una carpeta `packages/_smoke-test/package.json` mínima, confirmar que Bun la reconoce, eliminarla antes de cerrar la tarea — no debe quedar como artefacto final).

## Validación manual
`bun install` seguido de inspección de `bun.lock` para confirmar que refleja modo workspace.

## Rollback
Revertir el campo `workspaces` de `package.json` y volver a ejecutar `bun install` en modo no-workspace.

## Artefactos esperados
`package.json` raíz con `workspaces` configurado; `bun.lock` actualizado.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T03)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`
