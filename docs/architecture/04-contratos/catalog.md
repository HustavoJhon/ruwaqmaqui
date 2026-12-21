# Contrato · modules/catalog

> **Nota 2026-11-15.** Hay ampliaciones aditivas **propuestas** (variantes, modo bajo pedido, plazo, capacidad, atribución de autoría, precio en moneda base) en [ADR-0002](../decisions/ADR-0002-modelo-vendedor.md), [ADR-0003](../decisions/ADR-0003-modelo-producto.md) y [ADR-0004](../decisions/ADR-0004-preparacion-internacional.md). Este contrato no cambia hasta que se versione según `10-versionado/versionado-contratos.md`.

**Tipo:** Bounded Context
**Fase:** 1 · **Equipo propietario:** Comercio
**Responsabilidad:** Tienda, Producto, Colección. Fuente de verdad del catálogo — nunca procesa pagos ni envíos.

## Depende de (permitido)
- `artisan-identity` (query síncrona: dueño válido)
- `craft-taxonomy` (query síncrona: clasificación)
- `provenance-trust` (query síncrona: `getVerificationLevel` ≥ 2 antes de publicar un Producto)
- `permissions-audit`, `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- `commerce` — es Commerce quien lee de Catalog, nunca al revés (`DOM §10`)
- `content-authoring` — la relación es opcional y solo en la dirección Content→Catalog por referencia débil

## Contrato público (`index.ts`)

**Commands**
- `createStore(ownerId, ownerType) → StoreId`
- `publishProduct(storeId, input) → ProductId` — internamente valida `provenance-trust.getVerificationLevel(ownerId) >= 2` antes de aceptar
- `updateProductStock(productId, delta) → void`
- `createCollection(storeId, input) → CollectionId`

**Queries**
- `getStore(storeId) → StoreView | null`
- `getProduct(productId) → ProductView | null`
- `checkAvailability(productId, quantity) → boolean`
- `listProductsByStore(storeId) → ProductView[]`

**Tipos/DTOs expuestos**
- `StoreView`, `ProductView` (incluye precio, stock, media, `craftTermId`)
- `ProductSnapshot` — vista inmutable de un Producto en el momento de una consulta, usada por `commerce` para congelar el Pedido (`DOM §11`, invariante 13)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `TiendaCreada` | Al crear una Tienda | storeId, ownerId, ownerType |
| `ProductoPublicado` | Al publicar un Producto | productId, storeId, precio |
| `ColecciónCreada` | Al crear una Colección | collectionId, storeId |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `ArtesanoVerificado` | `provenance-trust` | Ninguna acción directa — Catalog consulta el nivel en el momento de publicar, no lo cachea de forma acoplada |

## API pública esperada
- **Estilo:** RPC interno para `apps/web`; lectura pública indexable desde `apps/site` (Fase 2-3)
- **Consumidores esperados:** `apps/web`, `apps/site`, `commerce`, `search-discovery` (Fase 2)
- **Operaciones de alto nivel:** crear Tienda, publicar Producto, gestionar stock, crear Colección, consultar disponibilidad

## Implementación actual (sesión 041)

Primera versión en [`modules/catalog`](../../../modules/catalog) ([sesión 041](../../development/sessions/2026-12-20-session-041.md)). Diferencias con lo descrito arriba:

- **Sin Tienda ni Colección:** el producto pertenece directamente al perfil de artesano (`artisan_profile_id`). La Tienda depende del Nivel 1 de `provenance-trust` (EPIC-05).
- **Publicación:** en lugar de `getVerificationLevel >= 2`, el perfil del artesano debe estar publicado (lo que exige el email verificado). Además: nombre, descripción, categoría, precio, al menos una foto y stock o plazo según la disponibilidad.
- **Estados:** `draft`, `published` y `archived`. Las lecturas públicas solo devuelven productos `published` de artesanos con el perfil publicado.
- **Precio:** unidades menores y moneda base del vendedor (ISO 4217), según ADR-0004; disponibilidad `ready_to_ship` (stock) o `made_to_order` (plazo), según ADR-0003. Sin variantes.
- **Commands** (con la cuenta de la sesión, nunca un ID de dueño): crear, editar, publicar, retirar, archivar, recuperar, y subir, describir, ordenar y quitar fotos. **Queries:** `searchCatalog` (búsqueda y filtros) y `getPublicProduct`. `checkAvailability`, `updateProductStock` y `ProductSnapshot` llegarán con `commerce` (EPIC-09).
- **Dependencias:** no importa otros módulos; `apps/api` inyecta la cuenta, las queries de `artisan-identity` y las de `craft-taxonomy`.
- **Medios:** puerto `MediaStorage`, hoy en disco local (`MEDIA_STORAGE_DIR`).
- **Eventos:** no se publican todavía (`packages/events` no tiene implementación).
- **API:** `/api/catalog`, con `GET /products`, `GET /products/:id` y `GET /media/...` públicas, y `/me/products...` del artesano. Tipo `CatalogRouter` para `hono/client`.

## Notas de versionado
`ProductSnapshot` es consumido por `commerce` para congelar Pedidos — es un contrato de solo-lectura que debe versionarse con extremo cuidado (aditivo únicamente); nunca se elimina un campo que `commerce` ya consuma sin coordinar la migración primero.
