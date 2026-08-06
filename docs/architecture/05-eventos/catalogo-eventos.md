# Catálogo Consolidado de Eventos de Dominio

Todo evento nace en el Event Storming del Domain &amp; Product Bible (`DOM §05`). Esta tabla es la asignación formal de cada evento a su módulo productor y consumidores, en la nomenclatura de arquitectura definida en esta carpeta — el paso que faltaba entre el Event Storming (conceptual) y el código (`packages/events`).

| Evento | Productor | Consumidores | Payload conceptual |
|---|---|---|---|
| `CuentaCreada` | `identity` | `notifications` (fase futura, email de bienvenida) | accountId, email |
| `EmailVerificado` | `identity` | `artisan-identity` | accountId |
| `PerfilDeArtesanoCreado` | `artisan-identity` | `provenance-trust`, `content-authoring`, `social-engagement` (Fase 3) | profileId, accountId, oficioId |
| `PerfilActualizado` | `artisan-identity` | `search-discovery` (Fase 2) | profileId |
| `VerificaciónSolicitada` | `provenance-trust` | `notifications`, `administration` | requestId, profileId |
| `ArtesanoVerificado` | `provenance-trust` | `artisan-identity`, `catalog`, `notifications`, `content-authoring` | profileId, nivel |
| `VerificaciónRechazada` | `provenance-trust` | `notifications` | profileId, motivo |
| `TécnicaRegistrada` | `craft-taxonomy` | `search-discovery` (Fase 2) | termId, tipo |
| `TiendaCreada` | `catalog` | `administration` | storeId, ownerId |
| `ProductoPublicado` | `catalog` | `search-discovery` (Fase 2), `content-authoring` (referencia opcional) | productId, storeId |
| `ColecciónCreada` | `catalog` | — | collectionId, storeId |
| `HistoriaPublicada` | `content-authoring` | `search-discovery` (Fase 2), `social-engagement` (Fase 3, notificar Seguidores) | storyId, authorId |
| `ProcesoPublicado` | `content-authoring` | `catalog` (referencia opcional) | processId, productId? |
| `PedidoIniciado` | `commerce` | — | orderId, buyerId |
| `PagoAprobado` / `PagoRechazado` | `commerce` | `notifications` | orderId |
| `PedidoConfirmado` | `commerce` | `notifications`, `reputation-reviews` (contexto), `analytics-insights` (Fase 2+) | orderId, storeId, total |
| `PedidoEnPreparación` | `commerce` | `notifications` | orderId |
| `PedidoEnviado` | `commerce` | `notifications` | orderId, tracking |
| `PedidoEntregado` | `commerce` | `notifications`, `reputation-reviews` (habilita Reseña), `trust-safety` (contexto) | orderId |
| `PedidoCancelado` | `commerce` | `notifications`, `trust-safety` (contexto) | orderId, motivo |
| `ReseñaPublicada` | `reputation-reviews` | `catalog` (recalcular puntuación mostrada) | reviewId, storeId, rating |
| `DisputaAbierta` | `trust-safety` | `notifications`, `administration` | disputeId, orderId |
| `DisputaResuelta` | `trust-safety` | `notifications` | disputeId, resolución |
| `ContenidoReportado` | `moderation` | `administration` | reportId, contentId |
| `ContenidoModerado` | `moderation` | `notifications` (al autor) | contentId, decisión |
| `AcciónAuditada` | `permissions-audit` | — (fuente de verdad de auditoría, no dispara reacciones) | actor, acción, recurso |
| `NotificaciónEnviada` | `notifications` | — (fin de cadena) | accountId, tipo |

## Regla de publicación

Todo evento nuevo se añade primero a esta tabla — con productor y al menos un consumidor previsto — antes de implementarse en `packages/events`. Un evento sin consumidor conocido es una señal de que probablemente no debería existir todavía (YAGNI aplicado a eventos, no solo a features).
