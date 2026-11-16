# ADR-0005 · Secuencia estratégica del roadmap en 7 fases

**Estado:** Aceptada
**Fecha:** 2026-11-15
**Decisores:** Product owner
**Sustituye / precisa a:** la agrupación por fases del roadmap unificado (`BP §07`) usada en `execution/01-product-backlog.md`, `execution/04-orden-implementacion/secuencia-implementacion.md` y `development/PROGRESS_TRACKER.md`

## Contexto

El roadmap anterior (`BP §07`) agrupaba las épicas en: 0 Fundación · 1 MVP comercial y narrativo · 2 Descubrimiento y Organizaciones · 3 Comunidad · 4 Educación y donaciones · 5 Presencia física · 6 Móvil y escala. Las decisiones oficiales de 2026-11 (ADR-0002, 0003 y 0004) piden una secuencia estratégica nueva:

0. Fundación técnica y validación
1. Identidad, artesanos, asociaciones y confianza
2. Historias de artesanos, contenido y catálogo
3. Personalización, inventario y gestión de producción
4. Ecommerce, checkout, pagos y pedidos
5. Internacionalización, envío y expansión internacional
6. Crecimiento, analítica y aplicaciones móviles

## Decisión

1. Se adopta la secuencia de 7 fases como **la numeración de fases vigente**. La correspondencia completa con las épicas está en [`docs/product/roadmap.md`](../../product/roadmap.md).
2. **Se conservan todos los identificadores `EPIC-01` a `EPIC-27`**, sus historias, sus criterios de aceptación y sus checklists. Solo cambia la fase a la que se asignan.
3. Las épicas nuevas usan los identificadores siguientes, sin reutilizar ninguno: EPIC-28 (Variantes y personalización), EPIC-29 (Producción bajo pedido), EPIC-30 (Envío internacional), EPIC-31 (Multimoneda y pagos internacionales) y EPIC-32 (Analytics & Insights).
4. Las épicas EPIC-21 a EPIC-24, que la nueva secuencia no menciona, **se conservan** como backlog sin fase asignada. No se descartan.
5. **Las dependencias entre épicas siguen siendo vinculantes** (`execution/03-dependencias/mapa-dependencias.md`). Si una fase estratégica entra en conflicto con una dependencia, gana la dependencia y la tensión se documenta en `product/roadmap.md`.
6. Los **archivos de épica no se editan** por esta reasignación: su encabezado "Fase: X" refleja la numeración `BP §07` y se interpreta mediante la tabla de correspondencia. Esto respeta la regla del Engineering Playbook de no modificar `02-epicas/` como efecto colateral. El backlog, la secuencia de implementación y el tracker llevan una nota de alineación.
7. El gate de la antigua Fase 1 (`BP §07`: artesanos activos con producto e historia, y primeras compras y reseñas reales) pasa a ser el **gate de cierre de la Fase 4 estratégica**.

## Alternativas consideradas

- **Renumerar las épicas para que sigan el orden de las fases.** Se descartó porque rompería todas las referencias cruzadas, la trazabilidad y la regla de IDs estables (`execution/00-metodologia.md`).
- **Editar el campo "Fase" en cada archivo de épica.** Se descartó por ahora: son contratos de trabajo, y la tabla de correspondencia evita duplicar la fuente de verdad. Puede hacerse más adelante en un cambio dedicado si el product owner lo prefiere.

## Consecuencias

- El orden recomendado de arranque **no cambia** para el trabajo inmediato: EPIC-01 (en curso) → EPIC-02 → EPIC-03 → EPIC-05, con EPIC-04 y EPIC-06 en paralelo. La diferencia es que **EPIC-17 se añade a la Fase 1** y hay que descomponerla.
- La cadena crítica cambia de destino: EPIC-01 → 02 → 03 → 05 → 08 → (28/29 según Q-023) → 09 → 12 → 14.

## Documentos afectados

- `docs/product/roadmap.md` (nuevo)
- `docs/execution/01-product-backlog.md`, `docs/execution/04-orden-implementacion/secuencia-implementacion.md` (notas de alineación)
- `docs/development/PROGRESS_TRACKER.md` (tabla de fases estratégicas)
