# T04 · Crear la topología física completa del monorepo

## Objetivo
Crear la estructura de carpetas completa definida en `docs/architecture/01-repositorio/estructura-fisica.md`: `apps/{site,web,api}`, los 13 `modules/*` de Fase 0-1, y los 9 `packages/*`, cada uno con un `package.json` mínimo — sin lógica de negocio ni código migrado todavía (eso es T05).

## Contexto
`docs/architecture/01-repositorio/estructura-fisica.md` ya fija exactamente qué carpetas deben existir. Esta tarea no decide nombres ni organización — los aplica literalmente.

Carpetas a crear:
- `apps/site/`, `apps/web/`, `apps/api/` (no `apps/mobile/`, que es Fase 6)
- `modules/identity/`, `modules/artisan-identity/`, `modules/craft-taxonomy/`, `modules/provenance-trust/`, `modules/permissions-audit/`, `modules/content-authoring/`, `modules/catalog/`, `modules/commerce/`, `modules/reputation-reviews/`, `modules/notifications/`, `modules/trust-safety/`, `modules/moderation/`, `modules/administration/`
- `packages/core/`, `packages/db/`, `packages/auth/`, `packages/events/`, `packages/validation/`, `packages/api-client/`, `packages/ui/`, `packages/i18n/`, `packages/config/`

Cada carpeta de `modules/*` recibe además la estructura interna fijada en el mismo documento: `domain/`, `application/`, `infrastructure/`, `presentation/`, `index.ts` — vacíos o con un stub mínimo, sin lógica.

## Justificación
Es la tarea bisagra de todo EPIC-01: bloquea absolutamente todo lo demás (T05 en adelante) porque ningún otro bloque tiene dónde colocar su código antes de que esta estructura exista (`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §9).

## Entradas
- `docs/architecture/01-repositorio/estructura-fisica.md` (fuente exacta de la estructura a crear).
- `docs/architecture/02-modulos/registro-modulos.md` (confirma los 13 módulos de Fase 0-1 y los 9 packages).

## Salidas esperadas
- Árbol de carpetas completo, cada una reconocida por Bun como paquete de workspace (con `package.json` mínimo: `name`, `version`, `private: true`, `main`/`types` apuntando a `index.ts`).
- Ningún módulo contiene lógica todavía — son cáscaras vacías listas para recibir código en sus épicas correspondientes (EPIC-02 en adelante).

## Dependencias
- T03 completada (workspaces configurados).

## Archivos que probablemente serán creados o modificados
- 3 `apps/*/package.json`
- 13 `modules/*/package.json` + `modules/*/index.ts` + subcarpetas `domain/`, `application/`, `infrastructure/`, `presentation/` (vacías o con `.gitkeep`)
- 9 `packages/*/package.json` + `packages/*/index.ts`

## Riesgos específicos
- Crear más estructura de la necesaria para Fase 0-1 (por ejemplo, módulos de Fase 2+ como `search-discovery`) sería alcance no pedido — esta tarea se limita estrictamente a los 13 módulos de Fase 0-1 ya listados, no a los 21 del registro completo.
- Un `package.json` mal formado en cualquier paquete puede romper `bun install` para todo el monorepo de una vez — verificar cada uno individualmente, no solo en bloque.

## Acceptance Criteria
- [ ] Given la estructura creada, when se compara carpeta por carpeta contra `docs/architecture/01-repositorio/estructura-fisica.md`, then coincide exactamente — ni una carpeta de más (de fases futuras) ni de menos.
- [ ] Given cada `modules/*`, when se inspecciona su interior, then contiene `domain/`, `application/`, `infrastructure/`, `presentation/` e `index.ts`, sin código de dominio real todavía.
- [ ] Given el monorepo completo, when se ejecuta `bun install` desde la raíz, then reconoce los 25 paquetes de workspace (3 apps + 13 modules + 9 packages) sin error.

## Definition of Done
- Los 25 paquetes de workspace existen, cada uno instalable, ninguno con lógica de negocio todavía.
- `bun install` y `bunx turbo run build --dry-run` reconocen la topología completa.

## Estrategia de pruebas
No aplica prueba automatizada de lógica (no hay lógica todavía) — la validación es estructural: `bun install` exitoso + inspección manual del árbol de carpetas contra la especificación de arquitectura.

## Validación manual
`find apps modules packages -maxdepth 1 -type d | sort` comparado línea por línea contra el árbol de `docs/architecture/01-repositorio/estructura-fisica.md`.

## Rollback
Eliminar las carpetas creadas (`rm -rf apps modules packages` sobre lo añadido en esta tarea) — no hay código funcional que perder porque T05 (la migración real de código) todavía no ha ocurrido.

## Artefactos esperados
Árbol completo de 25 paquetes de workspace, todos vacíos de lógica, todos instalables.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T04; §9, "T04 bloquea todo lo demás")
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.1.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`, `docs/architecture/02-modulos/registro-modulos.md`
