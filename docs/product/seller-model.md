# Modelo de vendedor

**[Confirmado]** El modelo de vendedor es **AMBOS**: artesanos individuales y asociaciones o comunidades artesanas ([ADR-0002](../architecture/decisions/ADR-0002-modelo-vendedor.md)).

## Actores

| Término de producto    | Término de dominio / código                        | Descripción                                                                     |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Artesano o artesana    | `Artesano` · `ArtisanProfile` (`artisan-identity`) | Persona que crea piezas a mano. Su identidad digital le pertenece (P2)          |
| Asociación o comunidad | `Organización` · `Organization` (`organizations`)  | Colectivo que representa a varios artesanos: asociación, cooperativa, comunidad |
| Miembro                | `Membresía` · `Membership` (`organizations`)       | La relación entre un artesano y una asociación                                  |
| Representante          | Rol delegado (`permissions-audit`)                 | Cuenta que opera en nombre de una asociación                                    |

> En la documentación de arquitectura existente el colectivo se llama **Organización** (`organizations`, EPIC-17). En producto se usa **asociación o comunidad**. Son el mismo concepto; ver [`glossary.md`](glossary.md).

## Reglas confirmadas

1. **[Confirmado]** Un artesano individual puede vender por su cuenta.
2. **[Confirmado]** Una asociación puede representar a varios artesanos.
3. **[Confirmado]** La identidad individual del artesano permanece **independiente** aunque esté asociado a un colectivo (P9). Su perfil, su historia y su verificación son suyos, no de la asociación.
4. **[Confirmado, invariante ya existente]** Una Tienda pertenece **exactamente a un** Artesano **o** a una Organización, nunca a ambos (`DOM §11` inv. 2, recogido en el contrato `catalog` y en [EPIC-08](../execution/02-epicas/EPIC-08-catalog.md)).
5. **[Confirmado, principio ya existente]** La plataforma no arbitra la gobernanza interna de los colectivos (P7).

## Relaciones

```mermaid
graph LR
  A[Cuenta · identity] -->|1:1| P[Perfil de Artesano]
  P -->|0..1| TA[Tienda individual]
  O[Asociación] -->|0..1| TO[Tienda colectiva]
  P -- Membresía N:M --> O
  R[Cuenta representante] -->|rol delegado| O
  TO -->|ofrece| PR[Producto]
  PR -.atribución de autoría.-> P
```

- **[Recomendación]** Membresía **N:M**: un artesano podría pertenecer a más de una asociación. **[Pendiente Q-010]** No está confirmado si se permite.
- **[Recomendación]** **Atribución de autoría**: un producto vendido por una tienda colectiva puede (y se recomienda que deba) referenciar al artesano o artesanos que lo hicieron, siempre con el consentimiento del artesano. Esta atribución es la forma de cumplir P9 en el catálogo.
- **[Recomendación]** Un artesano miembro **puede tener además su propia tienda individual**. No hay conflicto con la regla 4, porque son dos tiendas distintas con un único dueño cada una.

## Ciclo de vida de la membresía

**[Recomendación]**, pendiente de validar con asociaciones reales:

| Evento                      | Efecto sobre el artesano                                | Efecto sobre la asociación                                                                             |
| --------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Se une a una asociación     | Su perfil muestra la pertenencia. No pierde nada propio | Puede atribuirle productos de la tienda colectiva                                                      |
| Deja la asociación          | Conserva su perfil, sus historias y su verificación     | Conserva sus productos. La atribución histórica en pedidos ya hechos no se borra (snapshot del pedido) |
| La asociación se da de baja | Su perfil individual sigue intacto                      | Su tienda se cierra según el proceso de cierre de tienda **[Pendiente Q-014]**                         |

## Miembros sin presencia digital propia

Muchos artesanos miembros pueden no tener una cuenta, un correo o acceso habitual a internet.

- **[Recomendación]** La asociación puede crear un **perfil de miembro gestionado** que el artesano pueda **reclamar** más tarde con su propia cuenta. Una vez reclamado, el control pasa al artesano (P2).
- **[Pendiente Q-012]** Qué consentimiento hace falta, y en qué forma, para publicar el nombre, la imagen y la historia de un miembro gestionado.

## Verificación

- **[Confirmado, ya existente]** Los artesanos individuales siguen los niveles de verificación 0–3 (`provenance-trust`; ver [`artisan-stories.md`](artisan-stories.md)).
- **[Pendiente Q-013]** Cómo se verifica una asociación (constitución legal, representantes, miembros). No se asume ningún registro ni certificación oficial concretos.

## Cobros y pagos a vendedores

- **[Pendiente Q-011]** Cuando vende una tienda colectiva, ¿quién recibe el pago: la asociación (que reparte internamente, según P7) o cada artesano directamente? Ver [`commerce.md`](commerce.md#comisiones-y-pagos-a-vendedores).

## Impacto en el roadmap

Las asociaciones estaban diferidas a la antigua Fase 2 (EPIC-17, "por decisión de producto, no técnica", `BP §05`). La decisión oficial de 2026-11 las adelanta a la **Fase 1 estratégica**, junto con la identidad y la confianza. Ver [`roadmap.md`](roadmap.md) y [ADR-0005](../architecture/decisions/ADR-0005-secuencia-estrategica-roadmap.md).
