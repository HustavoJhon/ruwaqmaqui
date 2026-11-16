# Comercio: pedidos, producción, pagos y comisiones

Reglas de producto para el flujo transaccional. La base técnica está en el contrato [`commerce`](../architecture/04-contratos/commerce.md) y en [EPIC-09](../execution/02-epicas/EPIC-09-commerce.md). Confianza, reseñas y protección del comprador: [`trust.md`](trust.md). Envíos y monedas: [`internationalization.md`](internationalization.md).

## Lo que ya existía (sigue vigente)

- Carrito con validación de stock, checkout con dirección y método de pago, y un pedido que **congela** precio y disponibilidad (`DOM §11` inv. 13).
- Ciclo de vida: `Iniciado · Pagado · Confirmado · EnPreparación · Enviado · Entregado · Disputado · Cerrado · Cancelado`.
- El comprador puede cancelar antes del envío. Después del envío solo puede abrir una disputa (EPIC-12).
- El modelo debe estar preparado para dividirse en **sub-pedidos por tienda**, aunque el MVP puede ser de un solo vendedor.
- La reseña se habilita solo con un pedido entregado (EPIC-10).

## Ciclo de vida del pedido y de la producción

**[Recomendación]** ([ADR-0003](../architecture/decisions/ADR-0003-modelo-producto.md)): añadir un estado de producción **solo** para las líneas bajo pedido, con un cambio aditivo según `architecture/10-versionado/versionado-contratos.md`.

```mermaid
stateDiagram-v2
  [*] --> Iniciado
  Iniciado --> Pagado: pago aprobado
  Iniciado --> Cancelado: pago rechazado
  Pagado --> Confirmado
  Confirmado --> EnProducción: línea bajo pedido
  Confirmado --> EnPreparación: línea en stock
  EnProducción --> EnPreparación: pieza terminada
  EnPreparación --> Enviado: con seguimiento
  Enviado --> Entregado
  Enviado --> Disputado
  Entregado --> Cerrado
  Disputado --> Cerrado
  Confirmado --> Cancelado
  EnPreparación --> Cancelado
```

- **[Recomendación]** `EnProducción` muestra al comprador la fecha estimada de fin de producción y permite actualizaciones opcionales del artesano (fotos del avance). Es transparencia de producción (P11).
- **[Recomendación]** Si el artesano prevé un **retraso** respecto al rango prometido, debe avisar, y el comprador puede aceptar la nueva fecha o cancelar.
- **[Pendiente Q-060]** La política de **cancelación de piezas personalizadas o bajo pedido** una vez iniciada la producción (reembolso total, parcial o ninguno). Depende de la normativa de protección al consumidor de cada país de destino, que **no se ha analizado** (Q-061).
- **[Recomendación]** El snapshot del pedido incluye, además del precio: la variante elegida, las opciones de personalización, el plazo prometido, la atribución de autoría y la moneda (ADR-0003, ADR-0004).

## Pagos

- **[Confirmado]** Habrá integraciones de pago internacionales.
- **[Pendiente Q-070]** **No hay ningún proveedor de pago elegido ni validado.** El riesgo ya estaba documentado: no está confirmado que el proveedor con split payments (se mencionaba Stripe Connect) cubra la región de lanzamiento (`BIZ §doc13`). Hay que validarlo **antes** de empezar EPIC-09.
- **[Recomendación]** El proveedor de pago es infraestructura de `commerce` (un adaptador detrás de un puerto), nunca un módulo de dominio. Así se puede tener más de un proveedor por región sin cambiar el dominio.
- La moneda de pago es independiente de la de visualización ([`internationalization.md`](internationalization.md)).

## Comisiones y pagos a vendedores

- **[Pendiente Q-071]** **El modelo de comisión del marketplace no está definido en el repositorio.** La documentación existente cita `BIZ §doc10 (comisión)`, que no está disponible. No se inventa ningún porcentaje.
- **[Pendiente Q-011]** Quién recibe el pago de una venta de una tienda colectiva (asociación o artesano).
- **[Pendiente Q-072]** El calendario de liquidación (al entregar, tras el periodo de disputa, etc.), la moneda de liquidación al artesano y cómo se asumen los costes cambiarios.
- **[Recomendación]** La liquidación al vendedor debería producirse **después** de la confirmación de entrega o de un periodo sin disputas. Así es coherente con el flujo de disputas de EPIC-12.
- **[Recomendación]** El desglose que ve el artesano debe ser transparente: precio de venta, comisión, costes de pago y monto neto, en su moneda de liquidación.

## Fuera de alcance de este documento

- **[Confirmado, invariante]** Donaciones, inscripciones a cursos y reservas de experiencias **nunca** se modelan como un `Order`. Usan la capacidad de pago acotada de `commerce` (contrato `commerce`, `fase2-6-stubs.md`).
