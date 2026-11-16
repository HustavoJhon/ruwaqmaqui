# Visión de producto

> **Cómo leer `docs/product/`.** Cada afirmación lleva una de tres marcas:
>
> - **[Confirmado]**: decisión oficial del product owner. Es vinculante.
> - **[Recomendación]**: propuesta razonada de diseño. Puede cambiar sin un ADR, pero si se implementa se documenta.
> - **[Pendiente Q-xxx]**: no está decidido. La pregunta vive en [`open-questions.md`](open-questions.md).
>
> Nada de esta carpeta inventa acuerdos comerciales, certificaciones, capacidades de envío, proveedores de pago ni cumplimiento legal. Donde esos datos faltan, la marca es **[Pendiente]**.

## Propósito

**[Confirmado]** Ruwaqmaqui es un **marketplace internacional** que conecta a artesanos peruanos y a comunidades artesanas con clientes de todo el mundo.

**[Confirmado]** No es una tienda de comercio electrónico genérica. **Los artesanos son los protagonistas de la plataforma.** Cada producto hecho a mano se presenta con la identidad, la historia, el patrimonio cultural, las técnicas y los procesos de producción que lo hacen posible.

El problema de origen, recogido en la planificación temprana del proyecto ([`archive/legacy-doc/`](../archive/legacy-doc/README.md)), es que hay una demanda creciente de artesanas que **no tienen un lugar donde vender sus productos hechos a mano** con el valor que merecen.

## Visión a largo plazo

**[Confirmado]** Ser el lugar de referencia donde un comprador de cualquier país conoce **a quién** le compra, **cómo** se hizo lo que compra y **de dónde** viene. Ese conocimiento tiene que ser verificable, no una etiqueta de marketing.

**[Confirmado]** El Perú es el origen de la identidad comercial inicial. **[Confirmado]** La arquitectura es internacional desde la base ([ADR-0004](../architecture/decisions/ADR-0004-preparacion-internacional.md)). **[Pendiente Q-020]** Si en el futuro habrá vendedores de otros países depende de una aprobación estratégica que todavía no existe.

## Decisiones oficiales de producto (2026-11)

| Área               | Decisión                                                       | Detalle                                                                                                                                                                                                                                                                      | ADR                                                                                                                                |
| ------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Modelo de vendedor | **AMBOS**: artesanos individuales y asociaciones o comunidades | Una asociación puede representar a varios artesanos. La identidad individual del artesano se mantiene independiente aunque pertenezca a un colectivo                                                                                                                         | [ADR-0002](../architecture/decisions/ADR-0002-modelo-vendedor.md) · [`seller-model.md`](seller-model.md)                           |
| Modelo de producto | **AMBOS**: en stock, bajo pedido y personalizable              | Variantes configurables (colores, tallas, materiales). Cada artesano controla qué opciones ofrece. Se consideran la capacidad de producción y los tiempos estimados                                                                                                          | [ADR-0003](../architecture/decisions/ADR-0003-modelo-producto.md) · [`catalog.md`](catalog.md)                                     |
| Mercado            | **INTERNACIONAL**                                              | Español e inglés como idiomas iniciales. Alemán, francés y japonés como posibles idiomas futuros. Idioma, país de destino, moneda de visualización, moneda de pago y disponibilidad de envío son conceptos separados. No se asume que todos los países puedan recibir envíos | [ADR-0004](../architecture/decisions/ADR-0004-preparacion-internacional.md) · [`internationalization.md`](internationalization.md) |
| Secuencia          | Fases estratégicas 0–6                                         | La secuencia es estratégica: no descarta dependencias ni criterios de aceptación ya existentes                                                                                                                                                                               | [ADR-0005](../architecture/decisions/ADR-0005-secuencia-estrategica-roadmap.md) · [`roadmap.md`](roadmap.md)                       |

## Capacidades que la plataforma debe soportar

**[Confirmado]**, según la visión oficial:

- Artesanos individuales.
- Asociaciones y comunidades artesanas.
- Productos hechos a mano disponibles en stock.
- Productos hechos bajo pedido.
- Productos personalizables con variantes configurables.
- Perfiles de artesano con historias personales.
- Procedencia del producto y transparencia de producción.
- Compradores internacionales y, si se aprueba estratégicamente, vendedores internacionales en el futuro.
- Experiencias multilingües y multimoneda.
- Integraciones de envío internacional y de pago.

## Clientes objetivo

**[Recomendación]** Estas son hipótesis de trabajo, no segmentos validados con investigación. **[Pendiente Q-030]**

| Segmento                                         | Qué busca                                                                        | Implicación de producto                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Comprador internacional consciente               | Piezas auténticas, con un origen trazable y un impacto directo en quien las hizo | La historia y la verificación de origen se muestran antes de la compra. Precios en una moneda familiar. Transparencia sobre el envío y los plazos |
| Comprador de piezas personalizadas o por encargo | Una pieza única adaptada a su gusto (color, talla, material)                     | Configurador de variantes con los límites que fija el artesano. Plazos de producción explícitos                                                   |
| Comprador en Perú                                | Apoyar a artesanos locales y comprar con envío nacional                          | **[Pendiente Q-021]** No está confirmado que el mercado nacional sea un objetivo de lanzamiento                                                   |
| Comprador institucional o mayorista              | Pedidos en volumen a asociaciones                                                | **[Pendiente Q-031]** Fuera del alcance actual. Se menciona solo para no cerrar el modelo de datos                                                |

## Personas vendedoras

Ver [`seller-model.md`](seller-model.md) para las reglas de relación.

| Persona                                | Descripción                                                                                | Necesidades clave                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Artesana o artesano individual**     | Vende su propia obra con su nombre e identidad                                             | Ser dueño de su perfil e historia, controlar precios y opciones, recibir sus pagos                                                                           |
| **Asociación o comunidad artesana**    | Un colectivo que representa a varios artesanos (por ejemplo, una cooperativa de tejedoras) | Gestionar una tienda colectiva y mostrar a sus miembros sin borrar su identidad. **[Pendiente Q-011]** Cómo se reparten los cobros                           |
| **Representante de una asociación**    | La persona que opera la cuenta del colectivo                                               | Permisos delegados para publicar y gestionar pedidos en nombre del colectivo, con auditoría ([EPIC-06](../execution/02-epicas/EPIC-06-permissions-audit.md)) |
| **Artesano miembro de una asociación** | Pertenece a un colectivo y puede tener, o no, un perfil propio                             | Que su autoría se reconozca en las piezas que hace, aunque las venda el colectivo                                                                            |

## Superficies del producto

**[Recomendación]** Estas superficies se derivan de la planificación temprana (`archive/legacy-doc/pages.md`) y de la arquitectura física (`apps/site`, `apps/web`). No es una arquitectura de información aprobada. **[Pendiente Q-032]**

- **Pública** (`apps/site`, orientada a SEO): inicio, artesanos y asociaciones, historias, catálogo, ficha de producto, "acerca de".
- **Autenticada** (`apps/web`): cuenta, panel del artesano o asociación, gestión de catálogo y pedidos, verificación.
- **Operación interna**: moderación, Trust & Safety, administración ([EPIC-12](../execution/02-epicas/EPIC-12-trust-safety.md) a [EPIC-14](../execution/02-epicas/EPIC-14-administration.md)).

## Documentos relacionados

- [`principles.md`](principles.md): los principios que gobiernan cualquier decisión.
- [`glossary.md`](glossary.md): el vocabulario oficial en español e inglés.
- [`open-questions.md`](open-questions.md): todo lo que falta por decidir.
