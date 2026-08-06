# Contrato · modules/content-authoring

**Tipo:** Bounded Context
**Fase:** 1 · **Equipo propietario:** Contenido
**Responsabilidad:** Historia y Proceso — contenido narrativo durable y versionado. Co-requisito del MVP, no una función secundaria de Catalog (`BP §10`).

## Depende de (permitido)
- `artisan-identity` (query síncrona: autor válido)
- `craft-taxonomy` (query síncrona, opcional: clasificar un Proceso)
- `permissions-audit`, `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- `catalog` — la relación Content↔Catalog es opcional y se resuelve por referencia débil (un `productId` opcional en `Process`), nunca por FK obligatoria en ninguna dirección (`DOM §10`)

## Contrato público (`index.ts`)

**Commands**
- `publishStory(authorId, input) → StoryId`
- `editStory(storyId, input) → void` (crea nueva versión, conserva historial)
- `publishProcess(authorId, input, linkedProductId?) → ProcessId`

**Queries**
- `getStory(storyId) → StoryView | null`
- `getProcess(processId) → ProcessView | null`
- `listStoriesByAuthor(authorId) → StoryView[]`
- `listProcessesByProduct(productId) → ProcessView[]`

**Tipos/DTOs expuestos**
- `StoryView`, `ProcessView` (incluyen `authorId`, `authorType`: Artesano/Organización/Editor)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `HistoriaPublicada` | Publicación de Historia | storyId, authorId |
| `ProcesoPublicado` | Publicación de Proceso | processId, authorId, productId opcional |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `PerfilDeArtesanoCreado` | `artisan-identity` | Habilita autoría de contenido para ese perfil |
| `ArtesanoVerificado` | `provenance-trust` | Ninguna restricción de publicación depende de esto en Fase 1 (Historia solo requiere Nivel 1, no Nivel 2) |

## API pública esperada
- **Estilo:** RPC interno para `apps/web` (edición); REST/SSR de solo lectura para `apps/site` (SEO, Fase 2-3)
- **Consumidores esperados:** `apps/web`, `apps/site`, `search-discovery` (Fase 2, vía proyección)
- **Operaciones de alto nivel:** publicar/editar Historia, publicar Proceso, listar por autor o por producto vinculado

## Notas de versionado
El campo `linkedProductId` es opcional por diseño — un cambio que lo vuelva obligatorio rompería el invariante de dominio y no debe aceptarse en ninguna revisión de código, sin excepción.
