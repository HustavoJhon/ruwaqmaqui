# Progress Tracker

Estado real del proyecto. Este documento se actualiza con cada sesión de trabajo (ver `WORKFLOW.md`, OpenCode lo actualiza tras cada push exitoso) — nunca se reescribe de golpe. Las filas no se eliminan al cerrarse; el historial de cierre queda como registro permanente al final del documento, mismo espíritu de auditoría append-only que ya rige el resto del proyecto (`docs/architecture/04-contratos/permissions-audit.md`).

**Última actualización:** _(pendiente — se completa en la primera sesión real)_

## Leyenda de estado

`⬜ No iniciada` · `🟨 En progreso` · `✅ Cerrada` · `🟥 Bloqueada`

---

## Estado por Fase (roadmap unificado — `BP §07`)

| Fase | Objetivo | Estado | % avance | Fecha inicio | Fecha cierre | Gate cumplido |
|---|---|---|---|---|---|---|
| 0 — Fundación | Sentar identidad de confianza | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 1 — MVP comercial y narrativo | Validar narrativa + verificación → compra real | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 2 — Descubrimiento y Organizaciones | Hacer encontrable lo publicado | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 3 — Comunidad | Activar lazos sociales | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 4 — Educación, donaciones y confianza ampliada | Extender la relación económica | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 5 — Presencia física | Conectar identidad digital con experiencias reales | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 6 — Móvil y escala técnica | Extender alcance, preparar infraestructura de escala | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |

## Estado por Épica — Fase 0 y Fase 1 (descompuestas en historias y tareas)

| Épica | Fase | Estado | % avance | Fecha inicio | Fecha cierre | Historias hechas | Plan de implementación |
|---|---|---|---|---|---|---|---|
| EPIC-01 Infraestructura técnica base | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 6 | `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` |
| EPIC-02 Identity & Access | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 3 | _(pendiente)_ |
| EPIC-03 Artisan Identity | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-04 Craft Taxonomy mínima | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-05 Provenance & Trust — Niveles 1-2 | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 4 | _(pendiente)_ |
| EPIC-06 Permissions & Audit básico | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-07 Content Authoring | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 5 | _(pendiente)_ |
| EPIC-08 Catalog | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 4 | _(pendiente)_ |
| EPIC-09 Commerce básico | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 6 | _(pendiente)_ |
| EPIC-10 Reputation & Reviews | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-11 Notifications | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 3 | _(pendiente)_ |
| EPIC-12 Trust & Safety mínimo | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 3 | _(pendiente)_ |
| EPIC-13 Moderación básica | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-14 Administration mínima | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 1 | _(pendiente)_ |

## Estado por Épica — Fase 2 a 6 (backlog de alto nivel, no descompuestas todavía)

| Épica | Fase | Estado |
|---|---|---|
| EPIC-15 Search & Discovery | 2 | ⬜ |
| EPIC-16 Localization inicial | 2 | ⬜ |
| EPIC-17 Organizations & Governance | 2 | ⬜ |
| EPIC-18 Social & Engagement | 3 | ⬜ |
| EPIC-19 Publicaciones efímeras | 3 | ⬜ |
| EPIC-20 Messaging | 3 | ⬜ |
| EPIC-21 Learning | 4 | ⬜ |
| EPIC-22 Donations | 4 | ⬜ |
| EPIC-23 Consejo Asesor Cultural + Certificación Nivel 3 | 4 | ⬜ |
| EPIC-24 Events & Tourism | 5 | ⬜ |
| EPIC-25 Aplicación móvil | 6 | ⬜ |
| EPIC-26 Extracción selectiva de servicios | 6 | ⬜ |
| EPIC-27 API pública | 6 | ⬜ |

Estas filas permanecen en `⬜ No iniciada` hasta que su fase alcance el gate correspondiente y la épica se descomponga en historias (`docs/execution/00-metodologia.md`, planificación por olas) — en ese momento se les añade una tabla de tareas propia, siguiendo el mismo formato que EPIC-01 abajo.

## Detalle de tareas — EPIC-01 (única épica descompuesta a nivel de Task Specification hasta ahora)

| Tarea | Estado | Fecha | Sesión de implementación |
|---|---|---|---|
| T01 Confirmar línea base | ⬜ | __/__/____ | _(pendiente)_ |
| T02 Instalar Turborepo | ⬜ | __/__/____ | _(pendiente)_ |
| T03 Workspaces de Bun | ⬜ | __/__/____ | _(pendiente)_ |
| T04 Topología física | ⬜ | __/__/____ | _(pendiente)_ |
| T05 Migrar código existente | ⬜ | __/__/____ | _(pendiente)_ |
| T06 Ajustar imports | ⬜ | __/__/____ | _(pendiente)_ |
| T07 Gate — dev/build | ⬜ | __/__/____ | _(pendiente)_ |
| T08 Husky | ⬜ | __/__/____ | _(pendiente)_ |
| T09 lint-staged + Commitlint | ⬜ | __/__/____ | _(pendiente)_ |
| T10 Gate — pre-commit | ⬜ | __/__/____ | _(pendiente)_ |
| T11 Provisionar PostgreSQL | ⬜ | __/__/____ | _(pendiente)_ |
| T12 Drizzle a Postgres | ⬜ | __/__/____ | _(pendiente)_ |
| T13 Generar migración inicial | ⬜ | __/__/____ | _(pendiente)_ |
| T14 Aplicar y validar migración | ⬜ | __/__/____ | _(pendiente)_ |
| T15 Driver de Postgres | ⬜ | __/__/____ | _(pendiente)_ |
| T16 Convención ULID/UUIDv7 | ⬜ | __/__/____ | _(pendiente)_ |
| T17 `.env.example` + config Zod | ⬜ | __/__/____ | _(pendiente)_ |
| T18 Gate — Drizzle contra Postgres | ⬜ | __/__/____ | _(pendiente)_ |
| T19 GitHub Actions | ⬜ | __/__/____ | _(pendiente)_ |
| T20 PostgreSQL en CI | ⬜ | __/__/____ | _(pendiente)_ |
| T21 Gate — CI | ⬜ | __/__/____ | _(pendiente)_ |
| T22 Logger estructurado | ⬜ | __/__/____ | _(pendiente)_ |
| T23 Endpoint `/health` | ⬜ | __/__/____ | _(pendiente)_ |
| T24 Gate — `/health` | ⬜ | __/__/____ | _(pendiente)_ |
| T25 Checklist final | ⬜ | __/__/____ | _(pendiente)_ |
| T26 Marcar EPIC-01 completada | ⬜ | __/__/____ | _(pendiente)_ |

---

## Historial de cierre (registro permanente, nunca se elimina)

_(vacío — se añade una línea por cada Fase o Épica cerrada, en orden cronológico, y permanece aquí de forma indefinida)_

| Fecha | Ítem cerrado | Responsable de la revisión final |
|---|---|---|
| — | — | — |

## Referencias cruzadas
- `docs/execution/01-product-backlog.md` (fuente de la lista de épicas — este tracker no la reemplaza, la complementa con estado temporal)
- `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`
- `docs/execution/09-task-specifications/`
- `docs/development/IMPLEMENTATION_SESSION_TEMPLATE.md` (fuente de cada actualización de estado)
