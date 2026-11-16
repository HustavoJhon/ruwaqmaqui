# Roadmap estratégico

**[Confirmado]** Secuencia estratégica oficial en siete fases ([ADR-0005](../architecture/decisions/ADR-0005-secuencia-estrategica-roadmap.md)). Es una **secuencia estratégica**: no autoriza a descartar las dependencias ni los criterios de aceptación ya especificados. Se conservan todos los identificadores `EPIC-XX` existentes. Las épicas nuevas usan números a partir de EPIC-28.

El estado real de cada fase, épica y tarea vive **solo** en [`development/PROGRESS_TRACKER.md`](../development/PROGRESS_TRACKER.md). Este documento no lleva el estado.

## Fases y épicas

| Fase estratégica                                              | Objetivo                                                                                           | Épicas                                                                                                          | Fase anterior (BP §07)   |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **0 · Fundación técnica y validación**                        | Monorepo, PostgreSQL, CI, observabilidad, convenciones de i18n y dinero                            | EPIC-01                                                                                                         | 0                        |
| **1 · Identidad, artesanos, asociaciones y confianza**        | Cuentas, perfiles, colectivos, taxonomía, verificación, permisos y auditoría                       | EPIC-02, EPIC-03, EPIC-04, EPIC-05, EPIC-06, **EPIC-17** (adelantada)                                           | 0 (+ EPIC-17 desde la 2) |
| **2 · Historias, contenido y catálogo**                       | La historia precede al producto: historias, procesos, tiendas, productos y moderación de contenido | EPIC-07, EPIC-08, EPIC-13                                                                                       | 1                        |
| **3 · Personalización, inventario y producción**              | Variantes, opciones controladas por el artesano, bajo pedido, capacidad y plazos                   | **EPIC-28** (nueva), **EPIC-29** (nueva) · amplía el inventario de EPIC-08                                      | — (nueva)                |
| **4 · Ecommerce, checkout, pagos y pedidos**                  | Primera compra real de punta a punta con postventa                                                 | EPIC-09, EPIC-10, EPIC-11, EPIC-12, EPIC-14                                                                     | 1                        |
| **5 · Internacionalización, envío y expansión internacional** | Más idiomas, envío internacional, multimoneda en producción                                        | EPIC-16 (adelantada desde la 2), **EPIC-30** (nueva), **EPIC-31** (nueva)                                       | 2 (EPIC-16)              |
| **6 · Crecimiento, analítica y apps móviles**                 | Descubrimiento, comunidad, analítica, móvil y escala                                               | EPIC-15, EPIC-18, EPIC-19, EPIC-20, EPIC-25, EPIC-26, EPIC-27, **EPIC-32** (nueva)                              | 2, 3 y 6                 |
| **Sin fase asignada** (conservadas, no descartadas)           | Capacidades de la serie estratégica que la nueva secuencia no menciona                             | EPIC-21 Learning, EPIC-22 Donations, EPIC-23 Consejo Cultural + Certificación Nivel 3, EPIC-24 Events & Tourism | 4 y 5                    |

## Épicas nuevas (backlog de alto nivel, sin descomponer)

| ID      | Épica                                                  | Fase | Módulos                                       | Depende de       | Origen             |
| ------- | ------------------------------------------------------ | ---- | --------------------------------------------- | ---------------- | ------------------ |
| EPIC-28 | Variantes y personalización controlada por el artesano | 3    | `catalog`                                     | EPIC-08          | ADR-0003           |
| EPIC-29 | Producción bajo pedido, capacidad y plazos             | 3    | `catalog`, `commerce` (estados de producción) | EPIC-08, EPIC-28 | ADR-0003           |
| EPIC-30 | Envío internacional y zonas de envío                   | 5    | `commerce`                                    | EPIC-09          | ADR-0004           |
| EPIC-31 | Multimoneda y pagos internacionales                    | 5    | `commerce`, `packages/core`                   | EPIC-09          | ADR-0004           |
| EPIC-32 | Analytics & Insights                                   | 6    | `analytics-insights` (ya previsto)            | EPIC-09          | Fase 6 "analítica" |

Siguiendo la planificación por olas (`execution/00-metodologia.md`), estas épicas **se descomponen en historias cuando su fase alcanza el gate**, no antes.

## Dependencias preservadas y tensiones detectadas

La nueva secuencia respeta el grafo de [`execution/03-dependencias/mapa-dependencias.md`](../execution/03-dependencias/mapa-dependencias.md). Se mantienen las aristas existentes:

- EPIC-01 → EPIC-02 → EPIC-03 → EPIC-05 → EPIC-08 → EPIC-09, la cadena crítica, que se conserva entera.
- EPIC-07 depende de EPIC-03. EPIC-13 depende de EPIC-07 y EPIC-06. EPIC-14 depende de EPIC-05, EPIC-12 y EPIC-13.

Tensiones que hay que vigilar (no bloquean, pero exigen decisión al planificar cada fase):

1. **EPIC-17 (Organizations) en la Fase 1** necesita EPIC-02 (cuentas) y EPIC-03 (perfiles para la membresía). Todavía no tiene historias. Hay que descomponerla **antes** de cerrar la Fase 1, y resolver antes Q-010 a Q-013.
2. **EPIC-08 crea tiendas con dueño `Artesano XOR Organización`.** Si EPIC-17 no está lista al abrir la Fase 2, las tiendas colectivas se retrasan, pero el invariante ya lo permite.
3. **EPIC-11 (Notifications)** depende de EPIC-09 y queda en la Fase 4. Su historia US-11.2.1 (resultado de la verificación) se necesita funcionalmente en la Fase 1. **[Recomendación]** Mientras tanto, mostrar el estado en la interfaz (US-05.1.1 ya exige que el estado sea consultable) y no adelantar la épica entera.
4. **EPIC-09 en la Fase 4 frente a la multimoneda en la Fase 5.** La primera venta real ocurre antes de la expansión internacional completa. **[Recomendación]** EPIC-09 se implementa con un modelo de `Money` que lleva la moneda y con zonas de envío en lista blanca (ADR-0004), y habilita solo los países y monedas que estén confirmados (Q-022).
5. **El antiguo gate de "Fase 1"** (`BP §07`: N artesanos activos con producto e historia, y primeras compras y reseñas reales) ahora abarca las **Fases 2 a 4**. Se conserva como gate de cierre de la Fase 4.
6. **EPIC-28/29 en la Fase 3, antes de Commerce.** Si se quiere vender antes solo productos en stock, EPIC-09 puede empezar con productos en stock y EPIC-29 completarse después. Esto requiere decidirlo explícitamente al planificar la Fase 3 **[Pendiente Q-023]**.

## Lo que esta reorganización no cambia

- Los criterios de aceptación, las historias y los checklists de EPIC-01 a EPIC-14.
- Las Task Specifications T01–T26 de EPIC-01.
- Las reglas de dependencias entre módulos (`architecture/03-dependencias/`).
