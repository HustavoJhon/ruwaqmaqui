# Contrato · modules/reputation-reviews

**Tipo:** Bounded Context (Conformist de Commerce)
**Fase:** 1 · **Equipo propietario:** Comercio
**Responsabilidad:** Reseñas evidenciales, ligadas siempre a un Pedido entregado. Deliberadamente separado de `social-engagement` — no es una reacción social, es evidencia transaccional (`DOM §04`).

## Depende de (permitido)
- `commerce` (query síncrona: verificar `OrderStatus == Entregado` y que el actor es el `buyerId` de ese Pedido)
- `permissions-audit`, `packages/db`, `packages/core`

## Nunca depende de
- `catalog` directamente — toda referencia a Producto/Tienda llega ya resuelta a través de `commerce`

## Contrato público (`index.ts`)

**Commands**
- `submitReview(orderId, buyerId, rating, comment) → ReviewId` — rechaza si `orderId` no está "Entregado" o el `buyerId` no coincide (invariante `DOM §11`, ítem 6)
- `hideReview(reviewId, moderatorId, reason) → void` (solo `moderation`, vía su propio contrato — nunca edición directa)

**Queries**
- `getStoreRating(storeId) → { average: number, count: number }`
- `listReviewsByStore(storeId) → ReviewView[]`

**Tipos/DTOs expuestos**
- `ReviewView` (reviewId, orderId, buyerId, rating, comment, createdAt)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `ReseñaPublicada` | Reseña aceptada | reviewId, storeId, rating |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `PedidoEntregado` | `commerce` | Habilita la posibilidad de enviar `submitReview` para ese Pedido |

## API pública esperada
- **Estilo:** RPC interno; lectura pública indexable (`apps/site`, Fase 2-3)
- **Consumidores esperados:** `apps/web` (dejar reseña), `apps/site`/`catalog` (mostrar puntuación agregada)
- **Operaciones de alto nivel:** publicar reseña, consultar puntuación agregada, listar reseñas de una Tienda

## Notas de versionado
`getStoreRating` es consumido por `catalog` para mostrarlo en `ProductView`/`StoreView` — cambiar su forma requiere coordinación directa con el equipo de Comercio (mismo equipo, pero distinto módulo — la regla aplica igual).
