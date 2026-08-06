# Contrato · modules/permissions-audit

**Tipo:** Bounded Context — Open Host Service cross-cutting
**Fase:** 0 · **Equipo propietario:** Core Platform
**Responsabilidad:** autorización (RBAC/ABAC) y bitácora de auditoría append-only. El único módulo del que dependen todos y que no depende de ninguno de dominio.

## Depende de (permitido)
- `identity` (query síncrona: rol asociado a la cuenta)
- `packages/db`, `packages/core`

## Nunca depende de
- Cualquier `modules/*` de dominio, sin excepción (`00-principios.md`)

## Contrato público (`index.ts`)

**Commands**
- `recordAuditEntry(actor, action, resource, metadata) → void` — append-only, sin `update`/`delete` expuestos en el contrato

**Queries**
- `can(actorId, action, resource) → boolean`
- `getRole(actorId) → Role`
- `listAuditTrail(resourceId) → AuditEntry[]`

**Tipos/DTOs expuestos**
- `Role` (Visitante · Cliente · Artesano · Moderador · TrustAndSafety · Administrador)
- `AuditEntry` (actor, acción, recurso, timestamp, metadata) — inmutable

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `AcciónAuditada` | Cada `recordAuditEntry` | actor, acción, recurso, timestamp |

## Eventos que consume
Ninguno de forma síncrona — recibe llamadas directas de `recordAuditEntry` desde cualquier módulo que ejecute una acción sensible; también puede suscribirse a eventos de otros módulos para auto-registrar auditoría sin que cada módulo lo invoque manualmente (decisión de implementación, no de contrato).

## API pública esperada
- **Estilo:** RPC interno, consumido únicamente por otros módulos del backend — nunca expuesto directamente a `apps/web`
- **Consumidores esperados:** todos los módulos de backend
- **Operaciones de alto nivel:** verificar permiso, registrar auditoría, consultar bitácora de un recurso

## Notas de versionado
`can(actorId, action, resource)` es la función más invocada de todo el sistema — cualquier cambio en su firma requiere coordinación con absolutamente todos los equipos antes de desplegarse (ver `10-versionado/versionado-contratos.md`, categoría de máximo impacto).
