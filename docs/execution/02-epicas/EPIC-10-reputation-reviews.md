# EPIC-10 · Reputation & Reviews

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** S
**Dependencias:** EPIC-09
**Objetivo de negocio:** la reputación se construye con evidencia verificable, no con antigüedad de cuenta (`BIZ §doc2`, principio de dominio ya establecido en `DOM §02`, principio 12).
**Trazabilidad:** `DOM §04(Reputation & Reviews)` `DOM §11(invariante 6)` `GOV §02(Reseñas falsas)`

## Features

### FEAT-10.1 · Reseña evidencial

#### US-10.1.1 · Dejar una Reseña sobre un Pedido entregado
Como comprador, quiero dejar una Reseña solo sobre un Pedido que me fue entregado, para que mi opinión tenga respaldo real y no pueda falsificarse.

**Criterios de aceptación**
- Given un Pedido en estado "Entregado", when dejo una Reseña, then queda vinculada a ese Pedido específico y a mí como autor verificado de la compra.
- Given un Pedido no entregado (o de otro comprador), when intento dejar una Reseña sobre él, then la acción se rechaza a nivel de servidor (invariante `DOM §11`, ítem 6).

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-09
**Trazabilidad:** `DOM §11(invariante 6)` `GOV §02(caso Reseñas falsas)`

### FEAT-10.2 · Puntuación agregada

#### US-10.2.1 · Ver puntuación agregada de una Tienda
Como visitante, quiero ver la puntuación agregada de una Tienda basada en Reseñas verificadas, para evaluar su confiabilidad antes de comprar.

**Criterios de aceptación**
- Given una Tienda con Reseñas, when visito su página, then veo el promedio y el número de Reseñas que lo componen.
- Given una Tienda sin Reseñas todavía, when la visito, then se muestra un estado neutro, no un promedio en cero engañoso.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-10.1.1
**Trazabilidad:** `BIZ §doc6(Ownership de Reseña)`

## Checklist técnico (EPIC-10)

- [ ] Constraint a nivel de esquema: una Reseña requiere un `order_id` en estado "Entregado" y pertenece al `buyer_id` de ese Pedido
- [ ] Una Reseña es inmutable salvo edición del propio autor en ventana definida (`BIZ §doc6`) — ni el Artesano ni la plataforma pueden editarla

## Checklist QA (EPIC-10)

- [ ] Intentar dejar una Reseña sin Pedido entregado falla incluso llamando directamente a la API
- [ ] Un Artesano no puede editar ni borrar una Reseña de su propia Tienda
- [ ] La puntuación agregada se recalcula correctamente al añadir una nueva Reseña
