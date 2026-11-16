# Internacionalización, multimoneda y envío internacional

**[Confirmado]** El mercado es **INTERNACIONAL** y la plataforma está preparada para ello desde su base arquitectónica ([ADR-0004](../architecture/decisions/ADR-0004-preparacion-internacional.md)). El Perú es el origen de la identidad comercial inicial.

## Cinco conceptos independientes

**[Confirmado]** Idioma, país de destino, moneda de visualización, moneda de pago y disponibilidad de envío son conceptos **separados**. Ninguno se deduce de otro (P12).

| Concepto                    | Qué es                                                    | Formato **[Recomendación]**                        | Quién lo decide                                                           | Error que hay que evitar                                                       |
| --------------------------- | --------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **Idioma** (locale)         | En qué idioma se muestran la interfaz y el contenido      | BCP 47 (`es`, `en`; más adelante `de`, `fr`, `ja`) | El visitante, con un valor inicial por preferencia del navegador          | Deducir el idioma del país (un comprador en Alemania puede preferir el inglés) |
| **País de destino**         | A dónde se envía el pedido                                | ISO 3166-1 alfa-2                                  | El comprador, en el checkout                                              | Deducirlo del idioma o de la IP sin confirmación                               |
| **Moneda de visualización** | En qué moneda se **muestran** los precios como referencia | ISO 4217                                           | El visitante                                                              | Mostrarla como si fuera la moneda de cobro                                     |
| **Moneda de pago**          | En qué moneda se **cobra** realmente                      | ISO 4217                                           | Las capacidades del proveedor de pago para ese país **[Pendiente Q-070]** | Suponer que se puede cobrar en cualquier moneda                                |
| **Disponibilidad de envío** | Si un producto o tienda puede enviarse a un país          | Regla por tienda o producto × país                 | El vendedor y los acuerdos logísticos **[Pendiente Q-090]**               | **Suponer que todos los países pueden recibir envíos**                         |

## Idiomas

- **[Confirmado]** El español y el inglés son los idiomas iniciales.
- **[Confirmado]** Alemán, francés y japonés son posibles idiomas futuros (no comprometidos).
- **[Recomendación]** Los **textos de interfaz** se gestionan en `packages/i18n` (que hoy es un stub vacío).
- **[Confirmado, invariante ya existente]** El **contenido de los usuarios** (biografías, historias, descripciones de producto) **no se traduce automáticamente sin una relación de traducción registrada explícitamente** (`DOM §11` inv. 11, recogido en `fase2-6-stubs.md` para `localization-seo`). Se conserva el original y cada traducción es una versión vinculada, con su autoría (humana o asistida) declarada.
- **[Recomendación]** Si una traducción no existe, se muestra el original con un aviso del idioma, nunca un texto vacío.
- **[Pendiente Q-091]** Quién traduce las historias y fichas (el artesano, un voluntario, un servicio, traducción asistida revisada) y quién asume el coste.
- **[Pendiente Q-092]** Si se contemplan lenguas originarias del Perú (por ejemplo, quechua o aimara) para el contenido narrativo del artesano. No forma parte de la decisión oficial, pero afecta a P2.

## Multimoneda

**[Recomendación]** ([ADR-0004](../architecture/decisions/ADR-0004-preparacion-internacional.md)):

- **Dinero** = importe entero en unidades menores + código ISO 4217. Nunca un número decimal flotante. El value object `Money` ya estaba previsto en `packages/core`.
- El artesano fija su precio en una **moneda base del vendedor** (P5). **[Pendiente Q-073]** ¿PEN, USD o a elección del vendedor?
- La **moneda de visualización** es una conversión **informativa**, que indica la fecha y la fuente del tipo de cambio, y se etiqueta como aproximada si difiere de la moneda de cobro.
- El **importe cobrado** y el **importe liquidado** se registran en el pedido con su moneda y su tipo de cambio en el momento de la transacción (es una extensión del snapshot de `DOM §11` inv. 13).
- **[Pendiente Q-074]** La fuente oficial de los tipos de cambio y quién asume el riesgo cambiario.

## Envío internacional

- **[Confirmado]** Habrá integraciones de envío internacional. **[Confirmado]** No se asume que todos los países puedan recibir envíos.
- **[Pendiente Q-090]** **No hay ningún operador logístico, tarifa ni lista de países confirmados.**
- **[Recomendación]**:
  - **Zonas de envío** definidas como listas explícitas de países permitidos (lista blanca). Ningún país está habilitado por defecto.
  - La disponibilidad se evalúa **antes** del checkout: el comprador ve si el producto puede enviarse a su país sin tener que llegar al pago.
  - El plazo de tránsito se muestra por separado del plazo de producción y del de preparación ([`catalog.md`](catalog.md#capacidad-de-producción-y-plazos)).
  - Las restricciones aduaneras y de materiales (por ejemplo, fibras animales, maderas, semillas, piezas con valor patrimonial) se modelan como restricciones por país y material o técnica. **[Pendiente Q-093]** Requiere análisis legal y aduanero real.
  - **[Pendiente Q-094]** Quién paga los aranceles e impuestos de importación (DDP frente a DAP) y cómo se comunica.

## Impacto en el roadmap

La documentación anterior decía que el MVP opera **a propósito** en un solo idioma y mercado (`BP §10`) y difería la localización a la antigua Fase 2 (EPIC-16). La decisión oficial lo cambia así:

- La **preparación del modelo de datos** (locale, país, moneda y zonas) se establece **desde la Fase 0/1**, con decisiones de convención y no con funcionalidades.
- La **expansión internacional completa** (más idiomas, operadores de envío, pagos multimoneda en producción) es la **Fase 5 estratégica**.
- **[Pendiente Q-022]** Qué países y monedas se habilitan para la **primera venta real** (Fase 4).

Ver [`roadmap.md`](roadmap.md).
