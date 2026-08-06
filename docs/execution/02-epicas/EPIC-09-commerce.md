# EPIC-09 · Commerce básico

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** L
**Dependencias:** EPIC-08
**Objetivo de negocio:** validar el flujo de compra completo de punta a punta — el corazón transaccional del MVP.
**Trazabilidad:** `DOM §04(Commerce)` `DOM §05(Event Storming, Fase 4-5)` `DOM §11(invariantes 4 y 13)` `BIZ §doc7(Lifecycle Pedido)`

## Features

### FEAT-09.1 · Carrito

#### US-09.1.1 · Agregar Producto al carrito
Como comprador, quiero agregar Productos al carrito con validación de stock en tiempo real, para preparar mi compra.

**Criterios de aceptación**
- Given un Producto con stock disponible, when lo agrego al carrito, then se reserva la validación de stock (no el stock en sí, solo la comprobación) al momento de agregarlo.
- Given un Producto sin stock, when intento agregarlo, then se bloquea con mensaje claro.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-08
**Trazabilidad:** `DOM §05(US AgregarAlCarrito)`

### FEAT-09.2 · Checkout y pago

#### US-09.2.1 · Completar un Pedido
Como comprador, quiero completar un Pedido con dirección de envío y método de pago, para finalizar mi compra.

**Criterios de aceptación**
- Given un carrito con Productos disponibles, when completo dirección y pago, then se crea un Pedido en estado "Pagado" tras confirmación del proveedor de pago.
- Given un pago rechazado, when ocurre, then el carrito se libera y recibo el motivo del rechazo (`GOV §06`, transparencia individual).

**Complejidad:** L · **Prioridad:** Must · **Dependencias:** FEAT-09.1
**Trazabilidad:** `DOM §05(ProcesarPago, PagoAprobado/Rechazado)`

#### US-09.2.2 · Congelar precio y disponibilidad en el Pedido
Como comprador, quiero que el precio y la disponibilidad del Producto queden congelados en mi Pedido en el momento de la compra, para que cambios posteriores en el Catálogo no alteren lo que ya pagué.

**Criterios de aceptación**
- Given un Pedido confirmado, when el Artesano cambia el precio del Producto después, then mi Pedido conserva el precio original (invariante `DOM §11`, ítem 13).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-09.2.1
**Trazabilidad:** `DOM §11(invariante 13)`

### FEAT-09.3 · Ciclo de vida del Pedido

#### US-09.3.1 · Gestionar preparación y envío
Como artesano, quiero marcar un Pedido como "en preparación" y luego "enviado" con número de seguimiento, para mantener informado al comprador.

**Criterios de aceptación**
- Given un Pedido pagado, when lo marco "en preparación", then el comprador recibe notificación (`EPIC-11`).
- Given un Pedido en preparación, when lo marco "enviado" con número de seguimiento, then el estado y el seguimiento quedan visibles para el comprador.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-09.2.1
**Trazabilidad:** `BIZ §doc7(Lifecycle Pedido)`

#### US-09.3.2 · Confirmar entrega
Como comprador, quiero confirmar la entrega de mi Pedido, para cerrar el ciclo y habilitar dejar una Reseña.

**Criterios de aceptación**
- Given un Pedido "enviado", when confirmo su entrega, then el estado pasa a "Entregado" y se habilita la Reseña (`EPIC-10`).

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-09.3.1
**Trazabilidad:** `DOM §05(ConfirmarEntrega, PedidoEntregado)`

#### US-09.3.3 · Cancelar Pedido antes del envío
Como comprador, quiero cancelar un Pedido antes de que sea enviado, para recibir reembolso si cambio de opinión o hay un problema.

**Criterios de aceptación**
- Given un Pedido en estado "Pagado" o "En preparación", when lo cancelo, then se procesa el reembolso y el Artesano es notificado.
- Given un Pedido ya "Enviado", when intento cancelarlo, then la acción se bloquea — debe abrirse una disputa en su lugar (`EPIC-12`).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-09.3.1
**Trazabilidad:** `BIZ §doc7(Lifecycle Pedido)`

## Checklist técnico (EPIC-09)

- [ ] Snapshot de precio/stock almacenado en el propio Pedido, no referenciado en vivo al Producto
- [ ] Manejo de condición de carrera de inventario (dos compradores agotando el último stock simultáneamente) — señalado como error posible en el Event Storming (`DOM §05`)
- [ ] Integración de pago con proveedor validado para el mercado de lanzamiento (ver riesgo en `BIZ §doc13`, cobertura de Stripe Connect no confirmada para la región)
- [ ] Modelo preparado para descomponerse en sub-pedidos por Tienda si un Pedido llega a incluir Productos de varias Tiendas (regla de dominio, `DOM §05`) — aunque el MVP puede lanzar con single-vendor únicamente

## Checklist QA (EPIC-09)

- [ ] Un Pedido conserva el precio original aunque el Producto cambie de precio después
- [ ] Un Pedido no puede cancelarse una vez "Enviado" (prueba negativa)
- [ ] Un pago rechazado libera el carrito sin dejar stock bloqueado indebidamente
- [ ] La confirmación de entrega habilita la Reseña y no antes
