# Confianza, reseñas y protección del comprador

La confianza se apoya en cuatro piezas. Tres ya están especificadas en el backlog y una está pendiente de definir.

| Pieza                        | Qué garantiza                                          | Módulo · Épica                                                                         | Estado documental                                             |
| ---------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Verificación                 | Que quien vende es quien dice ser y practica el oficio | `provenance-trust` · [EPIC-05](../execution/02-epicas/EPIC-05-provenance-trust.md)     | Especificada (ver [`artisan-stories.md`](artisan-stories.md)) |
| Reseñas evidenciales         | Que las opiniones vienen de compras reales entregadas  | `reputation-reviews` · [EPIC-10](../execution/02-epicas/EPIC-10-reputation-reviews.md) | Especificada                                                  |
| Disputas y fraude            | Que existe un recurso cuando algo sale mal             | `trust-safety` · [EPIC-12](../execution/02-epicas/EPIC-12-trust-safety.md)             | Especificada (mínima, en parte manual)                        |
| Moderación de contenido      | Que el contenido narrativo respeta las normas          | `moderation` · [EPIC-13](../execution/02-epicas/EPIC-13-moderacion.md)                 | Especificada                                                  |
| **Protección del comprador** | Qué se reembolsa, cuándo y cómo                        | `commerce` + `trust-safety`                                                            | **[Pendiente Q-080]**                                         |

## Reseñas

**[Confirmado, ya existente]**:

- Solo reseña quien tiene un pedido **entregado** (P4).
- La puntuación agregada se calcula por tienda.
- Si hay pocas reseñas al principio, se comunica abiertamente por qué (son evidenciales, no compradas) en lugar de ocultar el conteo.

**[Recomendación]**, ajustes por las decisiones de 2026-11:

- En una tienda colectiva, la reseña pertenece a la **tienda**. Si el producto tenía atribución de autoría, la reseña puede mostrarse también en el perfil del artesano autor, siempre que el artesano lo consienta.
- En productos personalizados, la reseña distingue entre la **calidad de la pieza** y el **cumplimiento del plazo**, porque son dos promesas distintas (P11).

## Protección del comprador

- **[Pendiente Q-080]** **No hay ninguna política de protección del comprador definida** (garantía de devolución, plazos de reclamo, cobertura de daños en el envío internacional). No se promete ninguna al comprador hasta que exista (P13).
- **[Pendiente Q-061]** La normativa de consumo aplicable en cada país de destino.
- **[Confirmado, ya existente]** El flujo mínimo es: cancelar antes del envío, abrir una disputa después del envío y que Trust & Safety resuelva (EPIC-09, EPIC-12).
- **[Recomendación]** Las piezas personalizadas o bajo pedido necesitan una política explícita y diferente a la de los productos en stock (Q-060), y se muestra al comprador **antes** de pagar.

## Seguridad operativa

- **[Confirmado, ya existente]** Toda acción de un moderador o administrador sobre contenido o cuentas ajenas queda registrada en una bitácora de solo inserción (EPIC-06).
- **[Confirmado, ya existente]** Se separan funciones: ningún moderador es la única instancia sobre contenido con el que tiene relación directa.
