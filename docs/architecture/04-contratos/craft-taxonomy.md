# Contrato · modules/craft-taxonomy

**Tipo:** Bounded Context — Open Host Service (vocabulario compartido)
**Fase:** 0 · **Equipo propietario:** Core Platform
**Responsabilidad:** vocabulario controlado de oficios, técnicas, materiales y regiones — la clasificación que todo lo demás usa, sin clasificar nada por sí misma.

## Depende de (permitido)

- `packages/db`, `packages/core`

## Nunca depende de

- Cualquier `modules/*` que la consuma (`catalog`, `content-authoring`, `search-discovery`) — el vocabulario nunca conoce a sus consumidores

## Contrato público (`index.ts`)

**Commands**

- `registerCraftTerm(input) → CraftTermId` (uso interno/administrativo, no expuesto a artesanos directamente en Fase 0)
- `reportMissingCraft(input) → void` (registra solicitud de ampliación, no bloquea al usuario)

**Queries**

- `listCrafts() → CraftTerm[]`
- `listTechniquesByCraft(craftId) → TechniqueTerm[]`
- `getCraftTerm(craftId) → CraftTerm | null`

**Tipos/DTOs expuestos**

- `CraftTerm` (id, nombre, descripción)
- `TechniqueTerm` (id, craftId, nombre)

## Eventos que publica

| Evento              | Cuándo                     | Payload conceptual                            |
| ------------------- | -------------------------- | --------------------------------------------- |
| `TécnicaRegistrada` | Al añadir un término nuevo | termId, tipo (oficio/técnica/material/región) |

## Eventos que consume

Ninguno en Fase 0-1. En Fase 4, consumirá input del Consejo Asesor Cultural (`GOV §03`) cuando ese cuerpo se forme.

## API pública esperada

- **Estilo:** RPC interno de solo lectura para consumidores; administración vía panel interno (`administration`)
- **Consumidores esperados:** `artisan-identity`, `catalog`, `content-authoring` (todos por query síncrona), `search-discovery` (Fase 2, por evento/proyección)
- **Operaciones de alto nivel:** listar oficios, listar técnicas por oficio, reportar oficio faltante

## Notas de versionado

Los IDs de términos son estables de por vida — nunca se reutilizan ni se renombran destructivamente, dado que `catalog` y `artisan-identity` los referencian por ID (`docs/execution/EPIC-04`).

## Estado de implementación (2026-12-17, [sesión 037](../../development/sessions/2026-12-17-session-037.md))

| Elemento del contrato                                         | Estado                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Queries `listCrafts`, `getCraftTerm`, `listTechniquesByCraft` | Implementadas. Se obtienen de `createCraftTaxonomyModule({ db }).queries`; devuelven `CraftTermView` / `TechniqueTermView` (id, slug, nombre, descripción, `locale` de ADR-0004 y, en técnicas, `craftId`) y solo términos vigentes (`deleted_at` nulo) |
| RPC interno de solo lectura                                   | `GET /api/craft-taxonomy/crafts`, `/crafts/:craftId` y `/crafts/:craftId/techniques`, públicos y cacheables 5 min. `apps/web` los consume con `hono/client` mediante el tipo `CraftTaxonomyRouter`                                                      |
| Tablas                                                        | `craft_terms` y `technique_terms` (migración `0001_craft_taxonomy`). Técnica → oficio con `ON DELETE RESTRICT`; slug único global en oficios y único por oficio en técnicas                                                                             |
| Datos semilla                                                 | `infrastructure/seed-data.ts` (9 oficios, 25 técnicas, IDs fijos) y `bun run db:seed`, idempotente. **Lista provisional** pendiente de validación cualitativa (`DOM §15`)                                                                               |
| `registerCraftTerm`                                           | Pendiente: requiere el rol Administrador (EPIC-06) y el panel de `administration`                                                                                                                                                                       |
| `reportMissingCraft`                                          | Pendiente: llega con US-04.1.2, que depende de EPIC-03                                                                                                                                                                                                  |
| Evento `TécnicaRegistrada`                                    | Pendiente: `packages/events` sigue sin implementar                                                                                                                                                                                                      |
| Materiales y regiones                                         | Pendientes: sin tabla ni semilla todavía                                                                                                                                                                                                                |
