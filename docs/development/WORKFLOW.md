# Workflow — Claude ↔ OpenCode

La separación de responsabilidades entre quien implementa y quien integra al repositorio real. Ningún agente cumple ambos roles en la misma tarea — es la misma lógica de separación de funciones que ya rige el resto del proyecto (ningún Moderador es juez de su propio contenido, ver Governance Bible), aplicada ahora al propio proceso de desarrollo.

## Roles

| Rol | Agente | Responsabilidad |
|---|---|---|
| **Implementador** | Claude | Recibe la Task Specification, implementa, valida, documenta la sesión, entrega un informe |
| **Revisor e integrador** | OpenCode | Recibe el árbol de trabajo modificado y el informe, revisa de forma independiente, decide, hace commit y push si aprueba |

## Flujo

```mermaid
graph TD
  T[Task Specification asignada] --> C1[Claude implementa]
  C1 --> C2[Claude valida contra Acceptance Criteria]
  C2 --> C3[Claude documenta la sesión]
  C3 --> C4["Claude se auto-revisa (Code Review Checklist)"]
  C4 --> C5["Claude entrega informe — NO commit, NO push"]
  C5 --> O1[OpenCode recibe árbol de trabajo + informe]
  O1 --> O2["OpenCode revisa de forma independiente (mismo Code Review Checklist)"]
  O2 --> D{Aprobado?}
  D -->|Sí| O3["OpenCode hace commit (Conventional Commits) + push"]
  D -->|No| O4[OpenCode documenta motivo del rechazo]
  O4 --> C1
  O3 --> P[Actualización de Progress Tracker]
```

## Responsabilidades explícitas

### Claude (implementador)

**Siempre**
- Implementa exactamente el alcance de la Task Specification asignada.
- Ejecuta la validación descrita en la propia Task Spec antes de dar nada por terminado.
- Documenta la sesión con `IMPLEMENTATION_SESSION_TEMPLATE.md`.
- Se auto-revisa con `CODE_REVIEW_CHECKLIST.md` antes de entregar.
- Entrega un informe claro: qué se hizo, qué cambió, qué pasó en la validación, qué quedó pendiente.

**Nunca**
- Nunca ejecuta `git add`, `git commit`, `git push`.
- Nunca abre un Pull Request.
- Nunca modifica ramas ni la configuración de Git del repositorio.
- Nunca decide por sí mismo que una tarea "ya está lista para producción" — esa decisión es de OpenCode, tras su propia revisión.

### OpenCode (revisor e integrador)

**Siempre**
- Revisa el árbol de trabajo de forma independiente, sin asumir que la auto-revisión de Claude es suficiente — ejecuta el mismo `CODE_REVIEW_CHECKLIST.md` como verificación propia, no como formalidad.
- Si aprueba: hace el commit (siguiendo Conventional Commits, `docs/architecture/07-convenciones/nombres.md`) y el push correspondiente.
- Si rechaza: documenta el motivo específico (qué ítem del checklist falló, qué criterio de aceptación no se cumplió) y devuelve la tarea.
- Actualiza `PROGRESS_TRACKER.md` tras un push exitoso.

**Nunca**
- Nunca hace commit de un cambio que no pasó su propia revisión completa.
- Nunca modifica el alcance de la tarea por su cuenta — si detecta que el alcance implementado no coincide con la Task Spec, rechaza y explica, no corrige él mismo silenciosamente.
- Nunca omite la actualización del Progress Tracker tras un push exitoso.

## Ciclo de rechazo

Un rechazo no es un fracaso del proceso — es exactamente para lo que existe la separación de roles. Cuando OpenCode rechaza:
1. Documenta el motivo con la misma precisión que un Acceptance Criteria (qué falló, no una impresión general).
2. La tarea vuelve a Claude, que abre una **nueva** sesión de implementación (`IMPLEMENTATION_SESSION_TEMPLATE.md`) referenciando la anterior — no se sobrescribe el historial de sesiones previas.
3. El ciclo se repite hasta que OpenCode aprueba.

## Por qué esta separación

Ningún agente revisa su propio trabajo como única instancia de control antes de que llegue al historial permanente del repositorio. Es la misma razón por la que, en el propio producto, un Moderador nunca es la única instancia sobre contenido con el que tiene relación directa (Governance Bible, regla de recusación) — aquí se aplica al proceso de ingeniería en sí.

## Referencias cruzadas
- `docs/development/ENGINEERING_PLAYBOOK.md`
- `docs/development/CODE_REVIEW_CHECKLIST.md`
- `docs/architecture/07-convenciones/nombres.md` (Conventional Commits)
