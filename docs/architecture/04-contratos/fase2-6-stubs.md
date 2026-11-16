# Contratos Pendientes — Fase 2 a 6

> **Alineación 2026-11-15.** `organizations` se adelanta a la Fase 1 estratégica ([ADR-0002](../decisions/ADR-0002-modelo-vendedor.md)) y su contrato completo debe escribirse al empezar EPIC-17. `localization-seo` pasa a la Fase 5, aunque sus restricciones de datos aplican desde la Fase 1 ([ADR-0004](../decisions/ADR-0004-preparacion-internacional.md)).

Estos módulos existen como dominios en el Domain &amp; Product Bible (`DOM §04`) y como épicas de alto nivel en `docs/execution/01-product-backlog.md`, pero **su contrato completo se escribe al alcanzar el gate de su fase** (`BP §07`, `BP §08`) — no antes, siguiendo la misma planificación por olas ya adoptada en `docs/execution/00-metodologia.md`. Escribirlos en detalle hoy sería trabajo especulativo sobre relaciones que todavía no se han probado con datos reales de Fase 0-1.

Lo que sí queda fijado desde ahora, para que ningún equipo lo decida de forma incompatible más adelante:

| Módulo | Fase | Restricción ya conocida que su contrato deberá respetar |
|---|---|---|
| `search-discovery` | 2 | Proyección de solo lectura, reconstruible — nunca fuente de verdad (`DOM §10`) |
| `localization-seo` | 2 | No traduce automáticamente sin relación explícita de traducción registrada (`DOM §11`, invariante 11) |
| `organizations` | 2 | Una Tienda pertenece a exactamente un Artesano **o** una Organización, nunca ambos (`DOM §11`, invariante 2); la plataforma nunca arbitra su gobernanza interna (`BIZ §doc2`, principio 23; matizado en `GOV §10`) |
| `social-engagement` | 3 | Favorito (apunta a Producto) y Seguidor (apunta a identidad) son conceptos distintos — nunca la misma tabla polimórfica (`BP §10`) |
| `messaging` | 3 | Requiere que `trust-safety` ya tenga historial probado (riesgo de abuso, `BP §05`) |
| `learning` | 4 | Inscripción es agregado propio, solo consume la capacidad de pago acotada de `commerce` (ver `commerce.md`) |
| `donations` | 4 | Donación es agregado propio, nunca modelado como `Order`; siempre tiene destinatario explícito (`DOM §11`, invariante 5) |
| `events-tourism` | 5 | Reserva es agregado propio, mismo razonamiento que Donations/Learning |
| `analytics-insights` | 2+ | Consumidor puro de eventos, nunca fuente de verdad ni módulo consultado de forma síncrona por otros |

Cuando cualquiera de estos módulos entre en su fase, su contrato se escribe con `_plantilla-contrato-modulo.md` y este archivo se actualiza quitando esa fila.
