# ADR-0004 · Preparación internacional desde la base

**Estado:** Decisión de producto **Aceptada** · Mapeo arquitectónico **Propuesto**
**Fecha:** 2026-11-15
**Decisores:** Product owner (producto). Mapeo propuesto por Claude, pendiente de revisión
**Sustituye / precisa a:** "MVP opera en un solo idioma/mercado a propósito" (`BP §10`, citado en EPIC-16 de `execution/01-product-backlog.md`)

## Contexto

La documentación anterior difería la localización (EPIC-16, módulo `localization-seo`) a la antigua Fase 2 y lanzaba en un solo idioma y mercado. La decisión oficial de 2026-11 establece un mercado **internacional** con preparación **desde la base arquitectónica**: español e inglés al inicio, y alemán, francés y japonés como posibles idiomas futuros. Además, exige que idioma, país de destino, moneda de visualización, moneda de pago y disponibilidad de envío sean **conceptos separados**, y prohíbe suponer que todos los países pueden recibir envíos.

## Decisión

**Producto (Aceptada):** como describe [`docs/product/internationalization.md`](../../product/internationalization.md).

**Arquitectura (Propuesta):**

1. **No se crea ningún módulo nuevo.** Se reparte en lo ya previsto:

   | Concepto                                                                                            | Ubicación                                                                                                        |
   | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
   | Textos de interfaz (es, en…)                                                                        | `packages/i18n` (ya existe, hoy es un stub)                                                                      |
   | `Money` (importe entero en unidades menores + ISO 4217), `CountryCode`, `Locale` como value objects | `packages/core` (`Money` ya estaba previsto)                                                                     |
   | Traducciones de contenido de usuario (relación de traducción explícita, `DOM §11` inv. 11)          | `localization-seo` (ya previsto) y **cada módulo dueño de su contenido** guarda el idioma original de sus textos |
   | Moneda y país del pedido, tipo de cambio aplicado, zonas de envío                                   | `commerce`                                                                                                       |
   | Precio en moneda base del vendedor                                                                  | `catalog`                                                                                                        |
   | Adaptadores de proveedor de pago y logístico                                                        | `commerce/infrastructure` (puertos en `application/`)                                                            |

2. **Convenciones obligatorias desde la Fase 0/1** (no son funcionalidades, sino forma de los datos):
   - Todo importe monetario persistido lleva su código de moneda. Nunca se usa `float`.
   - Todo texto de usuario destinado al público guarda su **idioma original**.
   - Los países se almacenan como ISO 3166-1 alfa-2. Los idiomas, como BCP 47.
   - Ningún valor se deduce de otro: el idioma no implica el país, el país no implica la moneda (P12).
   - La disponibilidad de envío es una **lista blanca**: ningún país está habilitado por defecto.
3. **Expansión funcional en la Fase 5 estratégica**: EPIC-16 (localización), EPIC-30 (envío internacional) y EPIC-31 (multimoneda y pagos internacionales).
4. Se recomienda que la convención de identificadores de T16 (ULID/UUIDv7) y la de esquema de T17 (`packages/config`) se acompañen de estas convenciones en `architecture/07-convenciones/` cuando empiece la Fase 1. Se registrará como una actualización de la convención, no en esta sesión.

## Alternativas consideradas

- **Mantener un solo idioma y mercado hasta la Fase 5.** Se descartó porque contradice la decisión oficial y obligaría a migrar datos (importes sin moneda, textos sin idioma) más tarde, que es la operación más cara de revertir.
- **Implementar ya la multimoneda y el envío completos.** Se descartó por prematuro: no hay proveedor de pago ni logístico confirmados (Q-070, Q-090), y sería una funcionalidad comercial fuera del alcance de la Fase 0.
- **Deducir la moneda o el país del idioma o la IP.** Se descartó por P12.

## Consecuencias

- EPIC-16 se reubica en la Fase 5, pero sus restricciones de datos se aplican desde la Fase 1.
- La primera venta real (Fase 4) solo habilita los países y monedas confirmados (Q-022).
- `docs/execution/02-epicas/EPIC-09-commerce.md` no cambia: su checklist ya exige un "proveedor validado para el mercado de lanzamiento".

## Documentos afectados

- `docs/product/internationalization.md` (nuevo)
- `docs/execution/01-product-backlog.md` (nota de alineación)

## Preguntas abiertas

Q-022, Q-070, Q-073, Q-074, Q-090 a Q-094.
