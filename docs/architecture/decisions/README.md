# Architecture Decision Records (ADR)

Registro de decisiones de **arquitectura y gobierno del producto** que cambian o precisan lo ya documentado en `docs/`. Cada ADR es un archivo y es inmutable una vez aceptado: si una decisión cambia, se escribe un ADR nuevo que **sustituye** al anterior, y el anterior se marca como `Sustituido por ADR-XXXX`. Nunca se edita retroactivamente.

## Cuándo un ADR y cuándo un DEC

| Tipo                        | Dónde                                                 | Para qué                                                                                                                 |
| --------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **ADR-XXXX** (esta carpeta) | `docs/architecture/decisions/`                        | Decisiones que cambian un principio, un contrato de módulo, el roadmap, el modelo de producto o la estructura documental |
| **DEC-XXX**                 | `docs/development/DECISION_LOG_TEMPLATE.md` (formato) | Decisiones locales de implementación que no contradicen nada documentado (por ejemplo, qué librería ULID se usa)         |

## Numeración

`ADR-0001`, `ADR-0002`… con cuatro dígitos. Así no se confunden con los ADR internos de la Arquitectura Técnica externa (`ARQ`), que usan tres dígitos (por ejemplo, "ADR-002 Postgres", citado en `docs/execution/07-trazabilidad/matriz-trazabilidad.md`).

## Estados

`Propuesta` · `Aceptada` · `Sustituida por ADR-XXXX` · `Rechazada`

Si un ADR combina una **decisión de producto confirmada** con una **propuesta técnica** de cómo implementarla, separa explícitamente el estado de cada parte.

## Índice

| ADR                                                   | Título                                                         | Estado                                                                                                                                                     |
| ----------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ADR-0001](ADR-0001-docs-raiz-canonica.md)            | `docs/` como única raíz documental                             | Aceptada                                                                                                                                                   |
| [ADR-0002](ADR-0002-modelo-vendedor.md)               | Modelo de vendedor: artesanos individuales y asociaciones      | Producto: Aceptada · Arquitectura: Propuesta                                                                                                               |
| [ADR-0003](ADR-0003-modelo-producto.md)               | Modelo de producto: stock, bajo pedido y personalizable        | Producto: Aceptada · Arquitectura: Propuesta                                                                                                               |
| [ADR-0004](ADR-0004-preparacion-internacional.md)     | Preparación internacional desde la base                        | Producto: Aceptada · Arquitectura: Propuesta                                                                                                               |
| [ADR-0005](ADR-0005-secuencia-estrategica-roadmap.md) | Secuencia estratégica del roadmap en 7 fases                   | Aceptada                                                                                                                                                   |
| [ADR-0006](ADR-0006-separacion-ac2-gate-t07.md)       | Separar el AC2 del gate T07 y dejar la autenticación pendiente | Separación: Aceptada · T07a y D1–D8 (T12–T18): Aceptadas · D7 (T11): Aceptada el 2026-12-17, provisión pendiente · CORS y Task Spec de EPIC-02: Propuestas |

## Plantilla

```markdown
# ADR-XXXX · <título>

**Estado:** Propuesta | Aceptada | Sustituida por ADR-YYYY
**Fecha:** AAAA-MM-DD
**Decisores:** <rol, no nombre personal>
**Sustituye / precisa a:** <documento o ADR afectado>

## Contexto

## Decisión

## Alternativas consideradas

## Consecuencias

## Documentos afectados

## Preguntas abiertas
```
