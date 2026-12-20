# EPIC-04 · Craft Taxonomy mínima

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** S
**Dependencias:** ninguna — puede desarrollarse en paralelo a EPIC-02/03 (`BP §06`)
**Objetivo de negocio:** sin vocabulario compartido de oficios/técnicas, ni Catalog ni Search ni Learning tienen con qué clasificarse — es la laguna estructural que el Domain Bible identificó como ausente en la arquitectura técnica original.
**Trazabilidad:** `DOM §04(Craft Taxonomy & Heritage)` `DOM §10(Domain Relationships)` `BP §06`

## Features

### FEAT-04.1 · Vocabulario curado inicial

#### US-04.1.1 · Lista curada de oficios, técnicas, materiales y regiones

Como equipo de producto, quiero una lista curada inicial de oficios/técnicas/materiales/regiones, para poder clasificar perfiles y productos desde el primer día sin depender de un sistema de taxonomía completo.

**Criterios de aceptación**

- Given la lista inicial cargada, when se consulta la taxonomía, then devuelve al menos los oficios y técnicas relevantes al mercado de lanzamiento (a definir con input cualitativo, no solo con el equipo de producto — ver `DOM §15`).
- Given un término de la taxonomía, when se referencia desde otro módulo, then se hace por ID estable, nunca por texto libre duplicado.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** ninguna
**Trazabilidad:** `DOM §04` `DOM §18(Documentos que faltan)`

#### US-04.1.2 · Seleccionar oficio y técnica al crear el Perfil

Como artesano, quiero seleccionar mi oficio y técnica desde una lista controlada al crear mi Perfil, para que mi identidad quede correctamente clasificada desde el inicio.

**Criterios de aceptación**

- Given el formulario de creación de Perfil, when selecciono un oficio, then las opciones de técnica se filtran a las relevantes a ese oficio.
- Given que no encuentro mi oficio exacto en la lista, when lo reporto, then queda registrado como solicitud de ampliación de taxonomía (no bloquea la creación del perfil).

**Complejidad:** S · **Prioridad:** Should · **Dependencias:** US-04.1.1, EPIC-03
**Trazabilidad:** `DOM §04`

## Checklist técnico (EPIC-04)

- [x] Tabla de taxonomía versionada, con IDs estables (no texto libre como clave). Oficios y técnicas en `craft_terms` / `technique_terms`, migración `0001_craft_taxonomy`, IDs UUIDv7 ([sesión 037](../../development/sessions/2026-12-17-session-037.md)). Materiales y regiones en `material_terms` / `region_terms`, migración `0002_taxonomy_materials_regions` ([sesión 040](../../development/sessions/2026-12-20-session-040.md))
- [x] Datos semilla (`seed`) documentados y reproducibles, no cargados manualmente en producción. `bun run db:seed`, idempotente, desde `modules/craft-taxonomy/infrastructure/seed-data.ts` (sesión 037). El contenido de la lista es provisional hasta validarlo con artesanos (`DOM §15`)

## Checklist QA (EPIC-04)

- [ ] Un oficio no listado puede reportarse sin bloquear el flujo del usuario
- [x] La lista de técnicas se filtra correctamente al cambiar de oficio en el formulario. Formulario del perfil de artesano, verificado en Chromium headless ([sesión 040](../../development/sessions/2026-12-20-session-040.md))
