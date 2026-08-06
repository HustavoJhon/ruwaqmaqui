# Engineering Playbook

El flujo obligatorio desde que un agente recibe una Task Specification hasta que la marca como terminada. Ningún paso es opcional; ningún paso se reordena por conveniencia.

## Flujo completo

```mermaid
graph TD
  A[1. Recepción de la Task Specification] --> B[2. Verificación de dependencias]
  B --> C{Dependencias cerradas?}
  C -->|No| STOP1[Detener y reportar bloqueo]
  C -->|Sí| D[3. Lectura de contexto mínimo necesario]
  D --> E[4. Confirmación de alcance]
  E --> F[5. Implementación]
  F --> G[6. Validación contra Acceptance Criteria]
  G --> H{Todos verificados?}
  H -->|No| F
  H -->|Sí| I[7. Documentar la sesión]
  I --> J[8. Auto-revisión con Code Review Checklist]
  J --> K[9. Entrega de informe — sin commit, sin push]
  K --> L[10. Actualización de Progress Tracker]
```

## Paso a paso — qué consultar en cada uno

| # | Paso | Documento(s) a consultar |
|---|---|---|
| 1 | Recepción de la Task Specification | `docs/execution/09-task-specifications/TXX-*.md` de la tarea asignada |
| 2 | Verificación de dependencias | Campo "Dependencias" de la propia Task Spec; `docs/execution/08-implementation-plans/<EPIC>-implementation-plan.md` §2 (grafo de dependencias) |
| 3 | Lectura de contexto mínimo | La Task Spec es autocontenida por diseño (`docs/execution/09-task-specifications/README.md`). Si la tarea toca un módulo con contrato propio, además: `docs/architecture/04-contratos/<módulo>.md` |
| 4 | Confirmación de alcance | Secciones "Objetivo" y "Riesgos específicos" de la propia Task Spec |
| 5 | Implementación | `docs/architecture/00-principios.md`, `docs/architecture/07-convenciones/`, `docs/architecture/03-dependencias/` (límites de import) |
| 6 | Validación | Secciones "Acceptance Criteria", "Estrategia de pruebas" y "Validación manual" de la Task Spec; `docs/architecture/08-testing/estrategia-por-modulo.md` |
| 7 | Documentar la sesión | `docs/development/IMPLEMENTATION_SESSION_TEMPLATE.md` |
| 8 | Auto-revisión | `docs/development/CODE_REVIEW_CHECKLIST.md` |
| 9 | Entrega de informe | Ver `docs/development/WORKFLOW.md` — el informe es la unidad de traspaso a OpenCode |
| 10 | Actualización del tracker | `docs/development/PROGRESS_TRACKER.md` |

## Qué está permitido modificar

- El código dentro del módulo/paquete que la Task Spec declara como alcance (sección "Archivos que probablemente serán creados o modificados") — con margen razonable si la implementación real difiere levemente de lo previsto, siempre dentro del mismo módulo y sin violar `docs/architecture/03-dependencias/dependencias-permitidas.md`.
- El campo "Estado" (y solo ese campo) de la épica correspondiente en `docs/execution/01-product-backlog.md`, cuando la Task Spec lo indique explícitamente (ver `T26` como ejemplo ya documentado).
- `docs/development/PROGRESS_TRACKER.md` — actualización de estado, porcentaje y fechas.
- Crear (nunca editar retroactivamente) una nueva instancia de `IMPLEMENTATION_SESSION_TEMPLATE.md` y, si aplica, de `DECISION_LOG_TEMPLATE.md`.

## Qué nunca debe modificarse

- Los cinco documentos estratégicos congelados v1.0 (Arquitectura Técnica, Domain & Product Bible, Business Domain Bible, Governance Bible, Master Product Blueprint).
- Cualquier archivo dentro de `docs/execution/02-epicas/`, `docs/execution/09-task-specifications/` o `docs/architecture/04-contratos/` — estos son el contrato de trabajo, no un borrador. Un contrato de módulo solo cambia siguiendo su propio proceso de versionado (`docs/architecture/10-versionado/versionado-contratos.md`), nunca como efecto colateral de implementar una tarea.
- El historial de Git — ningún commit, push, ni apertura de Pull Request por parte del agente implementador (ver `WORKFLOW.md`).
- Cualquier archivo fuera del alcance declarado de la tarea, aunque parezca una mejora obvia — se documenta como hallazgo (`DECISION_LOG_TEMPLATE.md` si es una decisión técnica, o como nota de "pendiente" en la sesión) y se reporta, nunca se implementa sin haber pasado por ese registro.

## Reglas obligatorias para cualquier agente

1. No se empieza a trabajar sin una Task Specification asignada — ningún agente decide su propio alcance.
2. No se avanza con una dependencia declarada como no cerrada — se detiene y se reporta el bloqueo.
3. Ninguna tarea marcada como **Gate** en un Implementation Plan se omite ni se da por superada sin la verificación explícita que exige.
4. Ningún Acceptance Criteria se marca como cumplido sin haberse verificado realmente — nunca por optimismo o por inferencia de que "debería funcionar".
5. Ninguna decisión técnica no prevista en la documentación existente se resuelve en silencio — se registra en `DECISION_LOG_TEMPLATE.md` y, si contradice algo ya establecido, se escala en vez de decidirse unilateralmente.
6. Ningún acoplamiento nuevo entre módulos se introduce sin estar ya permitido en `docs/architecture/03-dependencias/dependencias-permitidas.md` — si hace falta uno nuevo, ese documento se actualiza primero, nunca después.
7. Toda sesión de trabajo se documenta con `IMPLEMENTATION_SESSION_TEMPLATE.md`, incluso si el resultado fue parcial o bloqueado — no solo las sesiones exitosas.
8. El agente implementador nunca hace commit, push ni abre Pull Requests, bajo ninguna circunstancia — ver `WORKFLOW.md` para el detalle de responsabilidades.

## Referencias cruzadas
- `docs/execution/09-task-specifications/README.md`
- `docs/execution/06-calidad/definition-of-done.md`
- `docs/architecture/00-principios.md`
- `docs/development/WORKFLOW.md`, `docs/development/CODE_REVIEW_CHECKLIST.md`
