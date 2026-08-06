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
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `TécnicaRegistrada` | Al añadir un término nuevo | termId, tipo (oficio/técnica/material/región) |

## Eventos que consume
Ninguno en Fase 0-1. En Fase 4, consumirá input del Consejo Asesor Cultural (`GOV §03`) cuando ese cuerpo se forme.

## API pública esperada
- **Estilo:** RPC interno de solo lectura para consumidores; administración vía panel interno (`administration`)
- **Consumidores esperados:** `artisan-identity`, `catalog`, `content-authoring` (todos por query síncrona), `search-discovery` (Fase 2, por evento/proyección)
- **Operaciones de alto nivel:** listar oficios, listar técnicas por oficio, reportar oficio faltante

## Notas de versionado
Los IDs de términos son estables de por vida — nunca se reutilizan ni se renombran destructivamente, dado que `catalog` y `artisan-identity` los referencian por ID (`docs/execution/EPIC-04`).
