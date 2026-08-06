# Contrato · modules/trust-safety

**Tipo:** Bounded Context
**Fase:** 1 · **Equipo propietario:** Confianza
**Responsabilidad:** disputas transaccionales y detección/investigación de fraude. Separado de `moderation` — investigación especializada, no primera línea (`GOV §01`).

## Depende de (permitido)
- `commerce` (query síncrona: estado del Pedido en disputa)
- `permissions-audit`, `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- `catalog`, `content-authoring` directamente — si una disputa involucra esos módulos, pasa por `commerce` o `moderation` según corresponda

## Contrato público (`index.ts`)

**Commands**
- `openDispute(orderId, actorId, reason, evidence) → DisputeId`
- `resolveDispute(disputeId, resolution, resolvedBy) → void`
- `flagSuspiciousPayment(orderId, pattern) → void`

**Queries**
- `getDispute(disputeId) → DisputeView | null`
- `listOpenDisputes() → DisputeView[]` (uso interno, `administration`)

**Tipos/DTOs expuestos**
- `DisputeView` (disputeId, orderId, estado, plazos según `GOV §04`)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `DisputaAbierta` | Al abrir | disputeId, orderId, actorId |
| `DisputaResuelta` | Al resolver | disputeId, resolución |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `PedidoEntregado`, `PedidoCancelado` | `commerce` | Contexto disponible para evaluar una disputa relacionada a ese Pedido |

## API pública esperada
- **Estilo:** RPC interno
- **Consumidores esperados:** `apps/web` (abrir disputa), `administration` (gestionar y resolver)
- **Operaciones de alto nivel:** abrir disputa, resolver disputa, señalar pago sospechoso

## Notas de versionado
Los plazos de resolución (`GOV §04`) son parte del contrato de negocio, no solo de UI — si cambian, deben actualizarse simultáneamente aquí y en el Governance Bible; este documento nunca diverge silenciosamente del original.
