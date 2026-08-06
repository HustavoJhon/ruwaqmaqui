# Matriz de Trazabilidad

Conecta cada Épica de Fase 0 y Fase 1 con las secciones específicas de los cinco documentos estratégicos que la originan o restringen. El detalle historia por historia vive dentro de cada archivo de `02-epicas/` (campo "Trazabilidad" en cada User Story) — esta matriz es la vista consolidada a nivel de épica.

| Épica | Arquitectura Técnica (`ARQ`) | Domain &amp; Product (`DOM`) | Business Bible (`BIZ`) | Governance Bible (`GOV`) | Blueprint (`BP`) |
|---|---|---|---|---|---|
| EPIC-01 Infraestructura técnica base | §01 §04 §06 §14 (ADR-002 Postgres) | — | — | — | §09 (riesgo scope creep) |
| EPIC-02 Identity &amp; Access | §02 §09 | §04 (Identity) | §04 (reglas de cuenta) | §01 (roles) | — |
| EPIC-03 Artisan Identity | — | §02 (principio 2) §04 (Artisan Identity) | — | — | §02 §03 |
| EPIC-04 Craft Taxonomy mínima | — | §04 (Craft Taxonomy &amp; Heritage) §10 §18 | — | §03 (Técnicas) | §06 |
| EPIC-05 Provenance &amp; Trust Niv. 1-2 | — | §04 (Provenance &amp; Trust) §11 (inv. 9) | §doc4 (verificación) | §03 (Verificación) §01 (roles) | §04 §05 |
| EPIC-06 Permissions &amp; Audit básico | §09 (RBAC/ABAC) | §11 (inv. 12) | — | §05 (Auditoría) §01 | — |
| EPIC-07 Content Authoring | — | §02 (principios 1, 5, 18) §04 §10 §11 (inv. 3) | — | — | §01 §10 (corrección de secuencia) |
| EPIC-08 Catalog | — | §04 (Catalog) §05 §11 (inv. 1, 2) | §doc4 (¿quién vende?) §doc2 (principio 12) | §02 (Productos falsificados) §03 | §05 §06 |
| EPIC-09 Commerce básico | — | §04 (Commerce) §05 (Fase 4) §11 (inv. 4, 13) | §doc7 (Lifecycle Pedido) §doc10 (comisión) §doc13 (pagos) | §04 (Disputas) | §06 (dependencia) §09 |
| EPIC-10 Reputation &amp; Reviews | — | §04 §11 (inv. 6) | §doc6 (ownership Reseña) | §02 (Reseñas falsas) | — |
| EPIC-11 Notifications | — | §04 §05 (Fase 5) | — | §06 (transparencia individual) | — |
| EPIC-12 Trust &amp; Safety mínimo | — | — | §doc11 (fraude) | §02 §04 §08 | §10 (dependencia oculta con Commerce) |
| EPIC-13 Moderación básica | — | §04 (Social — engagement) | — | §01 §02 (Contenido ofensivo) §08 | §10 |
| EPIC-14 Administration mínima | — | — | — | §01 (Dirección de Operaciones) §09 | §04 (journey Administrador) |

## Cómo leer esta matriz

- Un guion (—) significa que ese documento no impone una restricción directa sobre esa épica, no que la épica la ignore.
- Las secciones citadas usan la numeración de cada documento tal como se publicó en v1.0. Si un documento estratégico se revisa en el futuro y cambia su numeración, esta matriz debe actualizarse en el mismo cambio — no queda desincronizada en silencio.
- Esta matriz cubre únicamente Fase 0 y Fase 1. Cuando una fase posterior se descomponga en historias, se añade su propia sección a este archivo siguiendo el mismo formato.

## Hallazgos de trazabilidad relevantes para el desarrollo

- **EPIC-07 y EPIC-09** son las dos épicas con más referencias cruzadas de "corrección" (`BP §10`) — son las que materializan las dos correcciones más importantes que el propio Blueprint identificó sobre la documentación anterior (secuencia de Contenido, y Trust & Safety como prerrequisito de Commerce). Se recomienda tratarlas con especial cuidado de revisión antes de darlas por cerradas.
- **EPIC-05** es el punto de mayor convergencia de los cinco documentos (Domain, Business, Governance y Blueprint la referencian directamente) — es, en la práctica, la épica más "constitucional" de toda la Fase 0.
