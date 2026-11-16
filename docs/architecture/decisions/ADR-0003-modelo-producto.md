# ADR-0003 · Modelo de producto: stock, bajo pedido y personalizable

**Estado:** Decisión de producto **Aceptada** · Mapeo arquitectónico **Propuesto**
**Fecha:** 2026-11-15
**Decisores:** Product owner (producto). Mapeo propuesto por Claude, pendiente de revisión
**Sustituye / precisa a:** amplía los contratos `catalog` y `commerce` (cambios aditivos)

## Contexto

EPIC-08 y el contrato `catalog` modelan un producto con un precio y un stock únicos. La decisión oficial de 2026-11 exige además productos **bajo pedido**, productos **personalizables con variantes** (colores, tallas, materiales) controlados por el artesano, y que se tengan en cuenta la **capacidad de producción** y los **tiempos estimados**.

## Decisión

**Producto (Aceptada):** como describe [`docs/product/catalog.md`](../../product/catalog.md).

**Arquitectura (Propuesta):**

1. **No se crea ningún módulo nuevo** (ni `inventory`, ni `production`, ni `customization`).
2. **`catalog`** es dueño de la **oferta**:
   - El modo de disponibilidad del producto (`ready_to_ship` | `made_to_order`).
   - Las dimensiones y valores de opción, las variantes, las exclusiones y la personalización libre acotada.
   - El stock **por variante**.
   - El plazo de producción declarado (rango) y la capacidad declarada.
   - La atribución de autoría (ADR-0002).
3. **`commerce`** es dueño del **compromiso**:
   - El snapshot de la línea del pedido amplía `ProductSnapshot` con la variante, las selecciones de personalización, el plazo prometido y la moneda (ADR-0004). Es un cambio **aditivo**, según `10-versionado/versionado-contratos.md`.
   - El consumo del cupo de capacidad al confirmar un pedido bajo pedido, que es simétrico a la reserva de stock al confirmar.
   - El nuevo estado `EnProducción` en `OrderStatus` para las líneas bajo pedido, con el evento nuevo `PedidoEnProducción`. Es aditivo: los consumidores existentes de `PedidoConfirmado` no cambian.
4. La regla "**el artesano controla qué se puede personalizar**" (P10) se hace cumplir en el servidor: `commerce` valida las selecciones contra la definición vigente de `catalog` en el checkout, igual que hoy valida la disponibilidad.
5. Los valores de material y técnica referencian `craft-taxonomy` cuando existe un término. Esto ya está permitido (`catalog` → `craft-taxonomy`).
6. **Criterio de extracción futura:** si la planificación de la producción crece (cola de trabajo compartida entre los miembros de una asociación, materias primas), se reevalúa con un ADR nuevo la creación de un bounded context `production`. Hoy sería prematuro (P8, YAGNI).

## Alternativas consideradas

- **Un módulo `inventory` separado.** Se descartó: hoy el stock es un atributo de la oferta, y separarlo añadiría una dependencia síncrona más en el camino crítico del checkout sin un beneficio actual.
- **Modelar los productos personalizados como un pedido a medida fuera del catálogo** (presupuesto o cotización). Se descartó como modelo principal, porque la decisión oficial habla de variantes configurables dentro del catálogo. Las cotizaciones libres quedan como posible extensión **[Pendiente Q-040]**.
- **Reutilizar `EnPreparación` para la producción.** Se descartó porque mezcla dos plazos distintos (semanas de producción frente a días de embalaje) y contradice P11.

## Consecuencias

- Los contratos `catalog` y `commerce` necesitarán una versión nueva (aditiva) cuando se implementen EPIC-28/29. Hasta entonces no se modifican, y llevan solo una nota de referencia a este ADR.
- El checklist técnico de EPIC-09 ("snapshot de precio/stock") se amplía conceptualmente a variante, plazo y moneda.
- El riesgo de condición de carrera del inventario se extiende al **cupo de capacidad**.

## Documentos afectados

- `docs/product/catalog.md`, `docs/product/commerce.md` (nuevos)
- `docs/architecture/04-contratos/catalog.md`, `commerce.md` (nota de referencia)
- `docs/product/roadmap.md` (EPIC-28, EPIC-29)

## Preguntas abiertas

Q-023, Q-040, Q-041, Q-060.
