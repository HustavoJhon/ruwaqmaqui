# Perfiles, historias, procedencia y autenticidad

El corazón diferencial de Ruwaqmaqui. **[Confirmado]** El marketplace comunica la identidad, la historia, el patrimonio cultural, las técnicas y los procesos de producción detrás de cada producto hecho a mano.

## Perfil de artesano

**[Confirmado, ya existente]** ([EPIC-03](../execution/02-epicas/EPIC-03-artisan-identity.md), contrato [`artisan-identity`](../architecture/04-contratos/artisan-identity.md)):

- Incluye nombre, biografía, oficio, técnica y ubicación. El oficio y la técnica vienen de `craft-taxonomy`.
- Es público y legible sin iniciar sesión.
- Es válido aunque el artesano no tenga tienda ni productos (P2).
- Es independiente de la cuenta (`Account` 1:1 `ArtisanProfile`).

**[Recomendación]**, ampliaciones alineadas con las decisiones de 2026-11:

- Mostrar las **pertenencias a asociaciones** (ver [`seller-model.md`](seller-model.md)) sin que el perfil dependa de ellas.
- Un **perfil de asociación** equivalente, con la historia del colectivo, su comunidad o región y sus miembros (los que hayan dado su consentimiento).
- La biografía y las historias son **contenido localizable**: el texto original se conserva en el idioma del autor y se añaden traducciones explícitas ([`internationalization.md`](internationalization.md)).

## Historias y procesos

**[Confirmado, ya existente]** ([EPIC-07](../execution/02-epicas/EPIC-07-content-authoring.md), contrato [`content-authoring`](../architecture/04-contratos/content-authoring.md)):

| Tipo         | Qué es                                                                | Reglas                                                                             |
| ------------ | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Historia** | Narrativa sobre la trayectoria del artesano, su comunidad o su oficio | Requiere Verificación Nivel 1. Se versiona y nunca se sobrescribe en silencio (P6) |
| **Proceso**  | Cómo se hace una pieza (texto y medios)                               | Puede existir sin un producto. El vínculo con el producto es opcional y débil      |

- **[Confirmado, ya existente]** El contenido narrativo es un **co-requisito del lanzamiento comercial** (P1). Ningún artesano se considera "listo para vender" sin al menos una Historia o un Proceso publicados (`docs/execution/05-riesgos/riesgos-funcionales.md`).
- **[Recomendación]** Las asociaciones también pueden ser autoras (el contrato ya contempla `authorType: Artesano/Organización/Editor`).
- **[Pendiente Q-050]** La política de consentimiento y de representación cultural cuando una historia habla de una comunidad, sus símbolos o sus técnicas tradicionales. Sin el Consejo Asesor Cultural (EPIC-23), los casos ambiguos se escalan al equipo fundador (riesgo ya documentado).

## Procedencia y transparencia de producción

**[Confirmado]** La plataforma soporta la procedencia del producto y la transparencia de la producción.

**[Recomendación]**, qué datos de procedencia componen la ficha de un producto:

| Dato                                           | Fuente (módulo)                              | Estado                                  |
| ---------------------------------------------- | -------------------------------------------- | --------------------------------------- |
| Quién lo hizo (autor o autores)                | `artisan-identity` + atribución en `catalog` | Atribución: recomendación (ADR-0002)    |
| Quién lo vende (tienda individual o colectiva) | `catalog`                                    | Ya existente                            |
| Oficio, técnica, materiales                    | `craft-taxonomy`                             | Ya existente (EPIC-04)                  |
| Región o comunidad de origen                   | `craft-taxonomy` (regiones) + perfil         | Ya existente (EPIC-04 incluye regiones) |
| Proceso de elaboración                         | `content-authoring`                          | Ya existente                            |
| Nivel de verificación del vendedor             | `provenance-trust`                           | Ya existente                            |
| Tiempo de producción (bajo pedido)             | `catalog`                                    | Recomendación (ADR-0003)                |

## Autenticidad y verificación

**[Confirmado, ya existente]** (contrato [`provenance-trust`](../architecture/04-contratos/provenance-trust.md), [EPIC-05](../execution/02-epicas/EPIC-05-provenance-trust.md)):

| Nivel | Nombre               | Qué habilita                                                      |
| ----- | -------------------- | ----------------------------------------------------------------- |
| 0     | No verificado        | Tener un perfil público                                           |
| 1     | Identidad verificada | Crear una tienda y publicar historias                             |
| 2     | Origen verificado    | **Publicar productos** · insignia "Origen Verificado"             |
| 3     | Certificado          | Reservado a una fase posterior (EPIC-23, Consejo Asesor Cultural) |

- No se puede saltar de nivel. Cada rechazo incluye un motivo y una vía de apelación. Cada decisión queda auditada (EPIC-06).
- **[Confirmado, principio]** No se inventan certificaciones. El Nivel 3 **no** equivale a ninguna certificación oficial externa concreta mientras no exista un acuerdo real **[Pendiente Q-051]**.
- **[Pendiente Q-013]** Los niveles equivalentes para asociaciones.
- **[Pendiente Q-052]** Los criterios objetivos de Nivel 1 y 2. El riesgo ya está documentado: deben definirlos personas de Trust & Safety antes de abrir solicitudes reales.
