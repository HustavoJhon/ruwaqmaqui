# Contrato · modules/moderation

**Tipo:** Bounded Context
**Fase:** 1 · **Equipo propietario:** Confianza
**Responsabilidad:** visibilidad de contenido y comentarios reportados. Actúa sobre visibilidad, nunca edita contenido ajeno (`DOM §03`, definición de Moderador).

## Depende de (permitido)
- `content-authoring` (comando acotado: `setVisibility`, no edición de contenido)
- `permissions-audit`, `packages/db`, `packages/core`, `packages/events`

## Nunca depende de
- Ninguna capacidad de edición directa sobre el contenido de otro módulo — solo su visibilidad

## Contrato público (`index.ts`)

**Commands**
- `reportContent(contentId, contentType, reporterId, reason) → ReportId`
- `resolveReport(reportId, decision, moderatorId, reason) → void` — si `decision == hide`, invoca el comando acotado de visibilidad del módulo dueño del contenido (`content-authoring.setVisibility` u homólogo), nunca modifica el contenido en sí

**Queries**
- `getReport(reportId) → ReportView | null`
- `listPendingReports() → ReportView[]` (uso interno, `administration`)

**Tipos/DTOs expuestos**
- `ReportView` (reportId, contentId, contentType, motivo, estado)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `ContenidoReportado` | Al reportar | reportId, contentId, contentType |
| `ContenidoModerado` | Al resolver ocultando/removiendo | contentId, decisión, motivo |

## Eventos que consume
Ninguno de forma bloqueante en Fase 1 — recibe reportes por comando directo del usuario.

## API pública esperada
- **Estilo:** RPC interno
- **Consumidores esperados:** `apps/web` (reportar), `administration` (resolver)
- **Operaciones de alto nivel:** reportar contenido, resolver reporte (ocultar/remover con motivo)

## Notas de versionado
En Fase 1 no existe el Consejo Asesor Cultural (`GOV §01`, formado en Fase 4) — casos culturalmente ambiguos se escalan manualmente fuera de este contrato (proceso humano, no de software) hasta que ese cuerpo exista. Ver `docs/execution/EPIC-13`, riesgo funcional ya documentado.
