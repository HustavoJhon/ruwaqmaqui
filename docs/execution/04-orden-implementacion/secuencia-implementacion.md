# Orden Exacto de Implementación

> **Alineación 2026-11-15 ([ADR-0005](../../architecture/decisions/ADR-0005-secuencia-estrategica-roadmap.md)).** Los bloques 1–3 siguen vigentes para el trabajo inmediato, y además **EPIC-17 (Organizations) se suma a la Fase 1 estratégica**. A partir del Bloque 4 rige la secuencia de [`docs/product/roadmap.md`](../../product/roadmap.md): contenido y catálogo (Fase 2) → personalización y producción (Fase 3) → comercio (Fase 4). La "Regla de cierre de Fase 1" de este documento pasa a ser el gate de cierre de la **Fase 4 estratégica**.

Secuencia recomendada para Fase 0 + Fase 1, agrupada en bloques de trabajo (no "sprints" con fecha, dado que la duración real depende del tamaño del equipo — ver `00-metodologia.md` sobre complejidad relativa).

## Bloque 1 — Cimientos (nada más puede empezar antes)

1. **EPIC-01 · Infraestructura técnica base** completa — sin esto, ninguna otra épica tiene dónde correr.

## Bloque 2 — Identidad (secuencial dentro del bloque)

2. **EPIC-02 · Identity & Access**
3. **EPIC-03 · Artisan Identity**

En paralelo a este bloque, sin dependencia:

- **EPIC-04 · Craft Taxonomy mínima** (puede empezar desde el día 1 en paralelo al Bloque 1, ya que no depende de infraestructura de aplicación, solo de definición de contenido/datos semilla)

## Bloque 3 — Confianza y permisos

4. **EPIC-05 · Provenance & Trust — Niveles 1-2**
5. **EPIC-06 · Permissions & Audit básico** (puede empezar en paralelo al Bloque 2, ya que solo depende de EPIC-02)

## Bloque 4 — Comercio y narrativa (el corazón del MVP, en paralelo entre sí)

6. **EPIC-08 · Catalog**
7. **EPIC-07 · Content Authoring** *(en paralelo a EPIC-08 — equipos distintos si el tamaño del equipo lo permite; ver `03-dependencias/mapa-dependencias.md`)*

## Bloque 5 — Transacción

8. **EPIC-09 · Commerce básico** *(depende de EPIC-08 cerrada)*

## Bloque 6 — Confianza post-venta y operación (en paralelo entre sí)

9. **EPIC-10 · Reputation & Reviews**
10. **EPIC-11 · Notifications transaccionales**
11. **EPIC-12 · Trust & Safety mínimo**
12. **EPIC-13 · Moderación básica** *(puede empezar en paralelo a EPIC-12, en cuanto EPIC-07 y EPIC-06 estén cerradas)*

## Bloque 7 — Cierre operativo

13. **EPIC-14 · Administration mínima** *(última pieza — necesita EPIC-05, EPIC-12 y EPIC-13 para tener algo real que mostrar)*

## Regla de cierre de Fase 1

Fase 1 no se considera cerrada solo porque las 14 épicas estén "Hechas" en el sentido de código desplegado. Se considera cerrada cuando se cumple el criterio de `BP §07` (Fase 1): **N artesanos activos con producto + historia, y primeras compras y reseñas reales completadas de punta a punta** — es decir, cuando el sistema demuestra el flujo completo con datos reales, no solo con pruebas automatizadas.

## Recomendación explícita para el arranque de hoy

Si el equipo es pequeño (1-3 desarrolladores), empezar estrictamente en este orden: **EPIC-01 → EPIC-02 → EPIC-03 → EPIC-05 → EPIC-08**, incorporando EPIC-04 y EPIC-06 en cuanto haya capacidad ociosa dentro de ese mismo tramo. No paralelizar el Bloque 4 (EPIC-07/EPIC-08) hasta que exista más de un desarrollador disponible — hacerlo con un único desarrollador no acelera nada, solo fragmenta el foco.
