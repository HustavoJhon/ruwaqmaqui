# Glosario (lenguaje ubicuo)

Términos oficiales de producto y su correspondencia en el dominio y el código. Los eventos de dominio se nombran en español y PascalCase; los commands, módulos y código, en inglés (`architecture/07-convenciones/`).

| Español (producto)                | Inglés (código / UI en)            | Módulo                              | Definición                                                                                          |
| --------------------------------- | ---------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| Cuenta                            | Account                            | `identity`                          | Credenciales y sesión de una persona. No es su identidad pública                                    |
| Artesano / Artesana               | Artisan · `ArtisanProfile`         | `artisan-identity`                  | Persona que crea piezas a mano. Su perfil le pertenece                                              |
| Asociación / Comunidad artesana   | Association · `Organization`       | `organizations`                     | Colectivo que representa a varios artesanos. En la arquitectura existente se llama **Organización** |
| Membresía                         | Membership                         | `organizations`                     | Relación entre un artesano y una asociación                                                         |
| Representante                     | Representative (rol delegado)      | `permissions-audit`                 | Cuenta autorizada para operar en nombre de una asociación                                           |
| Tienda                            | Store                              | `catalog`                           | Escaparate con un único dueño: Artesano **o** Organización                                          |
| Producto                          | Product                            | `catalog`                           | Pieza ofrecida a la venta                                                                           |
| Variante                          | Variant                            | `catalog`                           | Combinación concreta de valores de opción de un producto                                            |
| Opción de personalización         | Customization option               | `catalog`                           | Eje configurable (color, talla, material) habilitado por el artesano                                |
| En stock                          | Ready to ship                      | `catalog`                           | La pieza ya existe y está en inventario                                                             |
| Bajo pedido                       | Made to order                      | `catalog`                           | La pieza se fabrica después de la compra                                                            |
| Capacidad de producción           | Production capacity                | `catalog`                           | Cuántas unidades bajo pedido puede atender el vendedor a la vez                                     |
| Plazo de producción               | Production lead time               | `catalog`                           | Rango estimado de días para fabricar una pieza bajo pedido                                          |
| Atribución de autoría             | Maker attribution                  | `catalog`                           | Referencia del producto al artesano o artesanos que lo hicieron                                     |
| Colección                         | Collection                         | `catalog`                           | Agrupación curada de productos                                                                      |
| Galería                           | Gallery                            | `catalog`                           | Medios de un producto                                                                               |
| Historia                          | Story                              | `content-authoring`                 | Narrativa versionada sobre un artesano, una comunidad o un oficio                                   |
| Proceso                           | Process                            | `content-authoring`                 | Cómo se hace una pieza. Vínculo opcional con un producto                                            |
| Oficio, Técnica, Material, Región | Craft, Technique, Material, Region | `craft-taxonomy`                    | Vocabulario curado compartido                                                                       |
| Verificación (Nivel 0–3)          | Verification level                 | `provenance-trust`                  | Grado de confianza verificado sobre la identidad y el origen                                        |
| Pedido                            | Order                              | `commerce`                          | Compra con snapshot congelado de precio, variante, plazo y moneda                                   |
| Sub-pedido                        | Sub-order                          | `commerce`                          | Parte de un pedido correspondiente a una sola tienda                                                |
| Reseña                            | Review                             | `reputation-reviews`                | Opinión de un comprador con un pedido entregado                                                     |
| Disputa                           | Dispute                            | `trust-safety`                      | Reclamo sobre un pedido, resuelto por Trust & Safety                                                |
| Idioma                            | Locale                             | `packages/i18n`, `localization-seo` | Idioma de la interfaz o del contenido (BCP 47)                                                      |
| País de destino                   | Destination country                | `commerce`                          | País de entrega (ISO 3166-1)                                                                        |
| Moneda de visualización           | Display currency                   | `packages/core` (Money)             | Moneda de referencia para mostrar precios                                                           |
| Moneda de pago                    | Payment / charge currency          | `commerce`                          | Moneda en la que se cobra realmente                                                                 |
| Zona de envío                     | Shipping zone                      | `commerce`                          | Lista explícita de países a los que se puede enviar                                                 |
| Liquidación                       | Payout                             | `commerce`                          | Pago neto al vendedor después de la comisión                                                        |
