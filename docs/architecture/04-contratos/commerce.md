# Contrato · modules/commerce

> **Nota 2026-11-15.** Hay ampliaciones aditivas **propuestas** (estado `EnProducción`, snapshot con variante, plazo y moneda, cupo de capacidad, zonas de envío, liquidaciones) en [ADR-0003](../decisions/ADR-0003-modelo-producto.md) y [ADR-0004](../decisions/ADR-0004-preparacion-internacional.md). Este contrato no cambia hasta que se versione según `10-versionado/versionado-contratos.md`.

**Tipo:** Bounded Context
**Fase:** 1 · **Equipo propietario:** Comercio
**Responsabilidad:** carrito, Pedido, pago, envío. El módulo con más dependientes externos futuros (Donations, Learning, Events & Tourism) vía su capacidad de pago acotada.

## Depende de (permitido)
- `catalog` (query síncrona: `getProduct`, `checkAvailability`, `ProductSnapshot`)
- `permissions-audit`, `packages/db`, `packages/core`, `packages/events`
- Proveedor de pago externo (infraestructura, no un módulo del dominio)

## Nunca depende de
- `catalog` de forma que escriba en él — la relación es de solo lectura, estrictamente
- `reputation-reviews`, `notifications` — son ellos quienes dependen de `commerce`, nunca al revés

## Contrato público (`index.ts`)

**Commands**
- `addToCart(buyerId, productId, quantity) → void`
- `checkout(cartId, shippingAddress, paymentMethod) → OrderId`
- `markOrderPreparing(orderId, sellerId) → void`
- `markOrderShipped(orderId, trackingInfo) → void`
- `confirmDelivery(orderId, buyerId) → void`
- `cancelOrder(orderId, actorId) → void`

**Queries**
- `getOrder(orderId) → OrderView | null`
- `getOrderStatus(orderId) → OrderStatus`

**Contrato acotado de pago (expuesto por separado — ver `03-dependencias/dependencias-permitidas.md`)**
- `charge(payerId, amount, purpose, metadata) → PaymentResult` — consumido por `donations`, `learning`, `events-tourism` en sus fases correspondientes, **sin acceso al resto del contrato de Commerce**

**Tipos/DTOs expuestos**
- `OrderView` (incluye snapshot de precio/producto congelado, invariante `DOM §11` ítem 13)
- `OrderStatus` (Iniciado · Pagado · Confirmado · EnPreparación · Enviado · Entregado · Disputado · Cerrado · Cancelado)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `PedidoIniciado` | Checkout iniciado | orderId, buyerId |
| `PagoAprobado` / `PagoRechazado` | Resultado del proveedor de pago | orderId, motivo si rechazo |
| `PedidoConfirmado` | Pago aprobado | orderId, storeId, total, productos |
| `PedidoEnPreparación` / `PedidoEnviado` / `PedidoEntregado` | Cambios de ciclo de vida | orderId, estado |
| `PedidoCancelado` | Cancelación | orderId, motivo |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| Ninguno de forma bloqueante — Commerce consulta `catalog` de forma síncrona en el momento del checkout, no reacciona a sus eventos |

## API pública esperada
- **Estilo:** RPC interno
- **Consumidores esperados:** `apps/web` (carrito, checkout, gestión de pedidos), `donations`/`learning`/`events-tourism` (solo la capacidad de pago acotada, fases posteriores)
- **Operaciones de alto nivel:** carrito, checkout, ciclo de vida del Pedido, cancelación

## Notas de versionado
`PedidoConfirmado` es el evento con más consumidores de todo el sistema (Notifications, Reputation, Analytics). Cualquier cambio de su payload sigue estrictamente la política aditiva de `10-versionado/versionado-contratos.md` — nunca se elimina o renombra un campo sin una versión nueva del evento.
