# Catálogo, personalización y producción

**[Confirmado]** El modelo de producto es **AMBOS** ([ADR-0003](../architecture/decisions/ADR-0003-modelo-producto.md)): productos listos para enviar con inventario disponible, productos hechos bajo pedido y productos personalizables con variantes configurables. Cada artesano controla qué opciones de personalización ofrece, y se tienen en cuenta la capacidad de producción y los tiempos estimados.

## Lo que ya existía (sigue vigente)

Estas reglas vienen del contrato [`catalog`](../architecture/04-contratos/catalog.md) y de [EPIC-08](../execution/02-epicas/EPIC-08-catalog.md):

- **Tienda**, **Producto**, **Colección** y **Galería** son conceptos de `catalog`.
- Para publicar un Producto hace falta la **Verificación Nivel 2** (Origen Verificado). Se valida en el servidor, no solo en la interfaz.
- El precio y el stock los fija el artesano (P5).
- El **Proceso** (`content-authoring`) puede vincularse a un Producto de forma opcional, nunca obligatoria.
- `commerce` congela un `ProductSnapshot` en cada pedido.

## Modos de disponibilidad

**[Confirmado]** Existen dos modos. **[Recomendación]** Que sean un atributo explícito del producto, no algo que se deduzca de "stock = 0".

| Modo                              | Qué significa                            | Qué limita la venta               | Qué ve el comprador antes de comprar         |
| --------------------------------- | ---------------------------------------- | --------------------------------- | -------------------------------------------- |
| **En stock** (`ready_to_ship`)    | La pieza ya existe                       | Unidades en inventario            | Disponibilidad y plazo de **despacho**       |
| **Bajo pedido** (`made_to_order`) | La pieza se fabrica después de la compra | Capacidad de producción declarada | Tiempo estimado de **producción** + despacho |

**[Recomendación]** La personalización es **ortogonal** al modo: un producto en stock puede tener variantes ya fabricadas (por ejemplo, tres colores en inventario), y un producto bajo pedido puede ser totalmente configurable.

## Variantes y personalización

**[Confirmado]** Hay variantes configurables, como colores, tallas y materiales, y **cada artesano controla qué opciones están disponibles** (P10).

**[Recomendación]**, modelo conceptual:

| Concepto                     | Descripción                                                                                         | Ejemplo                                |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------- |
| **Dimensión de opción**      | Un eje configurable definido por el artesano en un producto                                         | Color, talla, material, largo          |
| **Valor de opción**          | Un valor permitido dentro de una dimensión                                                          | "Rojo cochinilla", "M", "alpaca baby"  |
| **Variante**                 | Una combinación concreta de valores. Puede tener su propio stock, precio diferencial, plazo o fotos | Chompa · M · Rojo cochinilla           |
| **Personalización libre**    | Una entrada abierta del comprador, acotada por el artesano                                          | Iniciales bordadas (máx. 3 caracteres) |
| **Combinación no permitida** | Una exclusión explícita definida por el artesano                                                    | Talla XL no disponible en alpaca baby  |

- **[Recomendación]** Los valores de **material** y **técnica** deberían referenciar el vocabulario de [`craft-taxonomy`](../architecture/04-contratos/craft-taxonomy.md) cuando exista un término adecuado, para que la búsqueda y la procedencia sean coherentes. Los colores y las tallas pueden ser texto libre del artesano.
- **[Recomendación]** Un precio diferencial por variante se expresa como un precio absoluto de la variante, no como un recargo porcentual, para evitar ambigüedades al convertir monedas.
- **[Pendiente Q-040]** Si la personalización libre (texto, medidas, imágenes de referencia del comprador) entra en la primera versión o más adelante, y qué moderación requiere (riesgo de contenido ofensivo, ver EPIC-13).

## Capacidad de producción y plazos

**[Confirmado]** Se consideran la capacidad de producción y los tiempos de producción estimados.

**[Recomendación]**:

- Cada producto bajo pedido declara un **rango de tiempo de producción** (mínimo–máximo en días hábiles). El rango se muestra antes de la compra (P11).
- El artesano declara una **capacidad**: cuántas unidades bajo pedido puede tener en producción a la vez, por producto o en total. Cuando se alcanza, el producto se muestra como "lista de espera" o "temporalmente sin cupo", nunca como disponible.
- La **fecha estimada de entrega** que ve el comprador es la suma de tres partes: producción (si aplica), preparación y despacho, y tránsito al país de destino ([`internationalization.md`](internationalization.md)). Cada parte se muestra por separado.
- El artesano puede **pausar** la aceptación de pedidos (vacaciones, temporada agrícola, fiestas) sin despublicar su catálogo.
- **[Pendiente Q-041]** La capacidad de una **asociación**: ¿se declara a nivel de tienda colectiva, se agrega a partir de sus miembros o ambas cosas?

## Inventario

- **[Confirmado, ya existente]** `catalog` gestiona el stock (`updateProductStock`) y `commerce` comprueba la disponibilidad al hacer checkout.
- **[Recomendación]** El stock se registra **por variante** cuando el producto tiene variantes con existencias físicas.
- **[Confirmado, riesgo ya documentado]** Hay que resolver la condición de carrera del último stock al confirmar el pedido, no solo al añadirlo al carrito (`docs/execution/05-riesgos/riesgos-tecnicos.md`).

## Flujos: stock frente a bajo pedido

```mermaid
graph TD
  subgraph En stock
    S1[Comprador elige variante disponible] --> S2[Checkout · reserva de stock al confirmar]
    S2 --> S3[Pagado] --> S4[En preparación] --> S5[Enviado] --> S6[Entregado]
  end
  subgraph Bajo pedido
    M1[Comprador configura opciones permitidas] --> M2[Ve plazo estimado de producción]
    M2 --> M3[Checkout · consume cupo de capacidad]
    M3 --> M4[Pagado] --> M5[En producción] --> M6[En preparación] --> M7[Enviado] --> M8[Entregado]
  end
```

El detalle del ciclo de vida del pedido, incluidos los estados de producción, está en [`commerce.md`](commerce.md#ciclo-de-vida-del-pedido-y-de-la-producción).

## Procedencia en la ficha de producto

Ver [`artisan-stories.md`](artisan-stories.md). **[Recomendación]** La ficha muestra, en este orden: quién lo hizo (artesano o asociación, con atribución de autoría), cómo se hizo (Proceso vinculado), de dónde viene (región o comunidad de `craft-taxonomy`), el nivel de verificación y, por último, la sección de compra. Así se respeta P1 (EPIC-07, US-07.2.2: "Proceso destacado antes de la sección de compra").
