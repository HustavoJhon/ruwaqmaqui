# Contrato · modules/notifications

**Tipo:** Bounded Context — Consumidor puro
**Fase:** 1 · **Equipo propietario:** Contenido
**Responsabilidad:** entrega de notificaciones (email transaccional en Fase 1; push/in-app en fases posteriores). Nunca se consulta de forma síncrona por otro módulo (`DOM §04`).

## Depende de (permitido)
- `packages/events` (se suscribe a eventos de todos los módulos)
- `packages/db`, `packages/core`
- Proveedor de email externo (infraestructura)

## Nunca depende de
- Ningún `modules/*` de dominio de forma síncrona — solo escucha eventos, nunca hace preguntas

## Contrato público (`index.ts`)

**Commands**
- Ninguno expuesto a otros módulos para "enviar una notificación directamente" — toda notificación se dispara exclusivamente por reacción a un evento de dominio, nunca por invocación manual desde otro módulo (evita que Notifications se convierta en un servicio de mensajería genérico mal delimitado)

**Queries**
- `getNotificationLog(accountId) → NotificationLogEntry[]` (uso interno/soporte)

**Tipos/DTOs expuestos**
- `NotificationTemplate` (id, evento asociado, canal)
- `NotificationLogEntry`

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `NotificaciónEnviada` | Tras cada envío exitoso | accountId, tipo, canal |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `PedidoConfirmado`, `PedidoEnPreparación`, `PedidoEnviado`, `PedidoEntregado` | `commerce` | Notificar a comprador y/o artesano según el evento |
| `ArtesanoVerificado`, `VerificaciónRechazada` | `provenance-trust` | Notificar resultado con motivo (`GOV §06`, transparencia individual) |

## API pública esperada
- **Estilo:** ninguna API consumida por otros módulos — es puramente reactivo
- **Consumidores esperados:** ninguno directo; `administration` puede leer `getNotificationLog` para soporte
- **Operaciones de alto nivel:** ninguna expuesta como comando — el contrato real es la lista de eventos que consume

## Notas de versionado
Cada nuevo evento de dominio que deba generar una notificación se añade explícitamente a la tabla de "Eventos que consume" — un evento nuevo no genera notificación automáticamente por convención implícita, debe declararse aquí primero.
