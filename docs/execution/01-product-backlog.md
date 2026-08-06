# Product Backlog Maestro

Todas las épicas del roadmap unificado (`BP §07`). Fase 0 y Fase 1 están descompuestas en historias (ver `02-epicas/`). Fase 2 en adelante aparecen solo a nivel de épica — se descomponen al alcanzar el gate de la fase anterior (`00-metodologia.md`).

## Fase 0 — Fundación

| ID | Épica | Prioridad | Complejidad | Estado | Dependencias | Archivo |
|---|---|---|---|---|---|---|
| EPIC-01 | Infraestructura técnica base | Must | L | Descompuesta | — | `02-epicas/EPIC-01-infraestructura-base.md` |
| EPIC-02 | Identity & Access | Must | M | Descompuesta | EPIC-01 | `02-epicas/EPIC-02-identity-access.md` |
| EPIC-03 | Artisan Identity | Must | S | Descompuesta | EPIC-02 | `02-epicas/EPIC-03-artisan-identity.md` |
| EPIC-04 | Craft Taxonomy mínima | Must | S | Descompuesta | — (paralela a EPIC-02/03) | `02-epicas/EPIC-04-craft-taxonomy.md` |
| EPIC-05 | Provenance & Trust — Niveles 1-2 | Must | M | Descompuesta | EPIC-03 | `02-epicas/EPIC-05-provenance-trust.md` |
| EPIC-06 | Permissions & Audit básico | Must | M | Descompuesta | EPIC-02 | `02-epicas/EPIC-06-permissions-audit.md` |

## Fase 1 — MVP comercial y narrativo

| ID | Épica | Prioridad | Complejidad | Estado | Dependencias | Archivo |
|---|---|---|---|---|---|---|
| EPIC-07 | Content Authoring (Historia, Proceso) | Must | M | Descompuesta | EPIC-03 (paralela a EPIC-08) | `02-epicas/EPIC-07-content-authoring.md` |
| EPIC-08 | Catalog | Must | M | Descompuesta | EPIC-05 | `02-epicas/EPIC-08-catalog.md` |
| EPIC-09 | Commerce básico | Must | L | Descompuesta | EPIC-08 | `02-epicas/EPIC-09-commerce.md` |
| EPIC-10 | Reputation & Reviews | Must | S | Descompuesta | EPIC-09 | `02-epicas/EPIC-10-reputation-reviews.md` |
| EPIC-11 | Notifications transaccionales | Must | S | Descompuesta | EPIC-09, EPIC-05 | `02-epicas/EPIC-11-notifications.md` |
| EPIC-12 | Trust & Safety mínimo | Must | M | Descompuesta | EPIC-09, EPIC-06 | `02-epicas/EPIC-12-trust-safety.md` |
| EPIC-13 | Moderación básica | Must | S | Descompuesta | EPIC-07, EPIC-06 | `02-epicas/EPIC-13-moderacion.md` |
| EPIC-14 | Administration mínima | Should | S | Descompuesta | EPIC-12, EPIC-13, EPIC-05 | `02-epicas/EPIC-14-administration.md` |

## Fase 2 — Descubrimiento y Organizaciones *(no descompuesta)*

| ID | Épica | Prioridad orientativa | Notas |
|---|---|---|---|
| EPIC-15 | Search & Discovery | Should | Requiere volumen real de Catalog + Content de Fase 1 (`BP §06`) |
| EPIC-16 | Localization inicial | Should | MVP opera en un solo idioma/mercado a propósito (`BP §10`) |
| EPIC-17 | Organizations & Governance | Must (de su fase) | Multi-tenant colectivo, diferido de Fase 1 por decisión de producto, no técnica (`BP §05`) |

## Fase 3 — Comunidad *(no descompuesta)*

| ID | Épica | Prioridad orientativa | Notas |
|---|---|---|---|
| EPIC-18 | Social & Engagement (seguir, comentar, reaccionar, favoritos) | Should | Gate por usuarios activos mensuales (`BP §08`) |
| EPIC-19 | Publicaciones efímeras | Could | Vive en Social, no en Content Authoring (`DOM §09`) |
| EPIC-20 | Messaging | Should | Requiere Trust & Safety maduro (riesgo de abuso) |

## Fase 4 — Educación, donaciones y confianza ampliada *(no descompuesta)*

| ID | Épica | Prioridad orientativa | Notas |
|---|---|---|---|
| EPIC-21 | Learning (cursos, talleres) | Should | Reutiliza capacidad de pago de Commerce, agregado propio (`BIZ §doc4`) |
| EPIC-22 | Donations | Should | Nunca modelado como Pedido (invariante `DOM §11`) |
| EPIC-23 | Consejo Asesor Cultural + Certificación Nivel 3 | Must (de su fase) | Formación del cuerpo consultivo (`GOV §doc1`, `GOV §doc3`) — no es solo desarrollo de software |

## Fase 5 — Presencia física *(no descompuesta)*

| ID | Épica | Prioridad orientativa | Notas |
|---|---|---|---|
| EPIC-24 | Events & Tourism | Should | Booking es agregado propio, no un Pedido (`DOM §11`) |

## Fase 6 — Móvil y escala técnica *(no descompuesta)*

| ID | Épica | Prioridad orientativa | Notas |
|---|---|---|---|
| EPIC-25 | Aplicación móvil (React Native/Expo) | Should | Reutiliza `packages/*` TypeScript (`ARQ §08`) |
| EPIC-26 | Extracción selectiva de servicios | Could | Solo con evidencia real de carga (`ARQ §10`) |
| EPIC-27 | API pública | Won't (hasta Fase 6) | Explícitamente prematura antes (`BP §10`) |

## Resumen de alcance de este plan

- **27 épicas identificadas** en todo el roadmap.
- **14 épicas descompuestas en historias** (Fase 0 y Fase 1) — el foco ejecutable de este plan.
- **13 épicas en backlog de alto nivel** (Fase 2-6), a la espera de su gate de fase.
