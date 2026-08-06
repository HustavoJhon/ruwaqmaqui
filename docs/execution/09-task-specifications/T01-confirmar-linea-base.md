# T01 · Confirmar línea base del repositorio

## Objetivo
Verificar, sin modificar nada, que el estado actual del repositorio `ruwaqmaqui` coincide con el inventario asumido por el Implementation Plan de EPIC-01, antes de mover una sola línea de código.

## Contexto
El repositorio actual es un scaffold TSBS (TanStack + Bun + SQLite + Better Auth) de un solo nivel, sin monorepo. Estado conocido al momento de planificar:
- `package.json` raíz con scripts: `dev`, `dev:client`, `dev:server`, `build`, `start`, `gen:routes`, `db:generate`, `db:push`, `db:studio`, `lint`, `lint:fix`, `format`, `format:fix`, `typecheck`.
- Código fuente en `src/client/`, `src/routes/`, `src/server/` (con `src/server/index.ts`, `src/server/auth.ts`, `src/server/db/index.ts`, `src/server/db/schema.ts`), `src/style.css`, `src/vite-env.d.ts`, `src/routeTree.gen.ts`.
- `drizzle.config.ts` apuntando a dialecto `sqlite`, con migración `drizzle/0000_even_vulture.sql`.
- `oxlint.json`, `.oxfmtrc.json`, `tsconfig.json`, `vite.config.ts`, `Dockerfile`, `docker-compose.yml`, `.env` ya presentes y funcionales.
- Sin monorepo (`turbo.json`, `apps/`, `modules/`, `packages/` no existen todavía).
- Sin CI, sin Husky/lint-staged/Commitlint, sin tests.

## Justificación
Han pasado varias interacciones desde la auditoría original que estableció este inventario. Empezar a mover código sobre supuestos desactualizados es la forma más barata de introducir un defecto silencioso en la primera tarea del plan — más barato confirmarlo ahora que descubrir la discrepancia en T07.

## Entradas
- El propio repositorio en su estado actual (lectura únicamente).

## Salidas esperadas
- Confirmación explícita (documentada, no solo mental) de que el inventario de esta especificación sigue siendo exacto, o una lista de discrepancias encontradas.
- Si hay discrepancias, T02 en adelante no empieza hasta que se decida explícitamente cómo afectan al plan (no se improvisa sobre la marcha).

## Dependencias
Ninguna — es la primera tarea del plan.

## Archivos que probablemente serán creados o modificados
Ninguno. Esta tarea es de solo lectura.

## Riesgos específicos
- Confiar en el inventario sin verificarlo y descubrir una discrepancia recién en T05-T07, cuando ya hay trabajo de reubicación a medio hacer.

## Acceptance Criteria
- [ ] Given el repositorio en su estado actual, when se listan los archivos de `src/`, `package.json` y los archivos de configuración raíz, then coinciden exactamente con el inventario de la sección "Contexto" de esta especificación.
- [ ] Given cualquier discrepancia encontrada, when se documenta, then queda registrada explícitamente antes de iniciar T02.

## Definition of Done
- El inventario está confirmado línea por línea, o las discrepancias están documentadas y su impacto en T02-T26 fue evaluado explícitamente antes de continuar.

## Estrategia de pruebas
No aplica (tarea de verificación, no de implementación).

## Validación manual
Ejecutar `git status`, `git ls-files` y `cat package.json` sobre el repositorio y comparar manualmente contra el inventario de "Contexto".

## Rollback
No aplica — no se modifica nada.

## Artefactos esperados
Confirmación explícita de línea base (documento corto o nota de cierre de esta tarea) — sin cambios en el repositorio.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T01)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md`
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`
