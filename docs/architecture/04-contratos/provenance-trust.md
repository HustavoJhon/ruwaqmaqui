# Contrato · modules/provenance-trust

**Tipo:** Bounded Context
**Fase:** 0 · **Equipo propietario:** Confianza
**Responsabilidad:** verificación de identidad y origen del artesano. Sostiene la promesa central de autenticidad de la plataforma (`DOM §02`, principio 7).

## Depende de (permitido)
- `artisan-identity` (query síncrona: perfil existe)
- `permissions-audit` (autorizar quién puede revisar solicitudes, auditar decisiones)
- `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- `catalog` — es Catalog quien consulta a `provenance-trust`, nunca al revés (`DOM §10`)

## Contrato público (`index.ts`)

**Commands**
- `requestIdentityVerification(profileId, evidence) → VerificationRequestId`
- `requestOriginVerification(profileId, evidence) → VerificationRequestId`
- `reviewVerification(requestId, decision, reason) → void` (rol Trust & Safety)

**Queries**
- `getVerificationLevel(profileId) → 0 | 1 | 2 | 3`
- `getVerificationRequest(requestId) → VerificationRequestView | null`
- `listPendingVerifications() → VerificationRequestView[]` (uso interno, `administration`)

**Tipos/DTOs expuestos**
- `VerificationLevel` (0 No verificado · 1 Identidad · 2 Origen · 3 Certificado — Nivel 3 reservado a Fase 4, `GOV §03`)
- `VerificationRequestView`

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `VerificaciónSolicitada` | Al enviar una solicitud | requestId, profileId, nivelSolicitado |
| `ArtesanoVerificado` | Aprobación | profileId, nivelAlcanzado |
| `VerificaciónRechazada` | Rechazo | profileId, motivo |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `PerfilDeArtesanoCreado` | `artisan-identity` | Habilita el flujo de solicitud de verificación |

## API pública esperada
- **Estilo:** RPC interno
- **Consumidores esperados:** `apps/web` (solicitud y estado), `administration` (revisión)
- **Operaciones de alto nivel:** solicitar verificación (Nivel 1/2), revisar solicitud, consultar nivel actual

## Notas de versionado
`getVerificationLevel` es consultado en el camino crítico de `catalog` (bloquea publicación de Producto sin Nivel 2) — debe mantenerse disponible con baja latencia; cualquier cambio de su forma de retorno es breaking para `catalog`.
