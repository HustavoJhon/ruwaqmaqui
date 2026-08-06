# T26 · Marcar EPIC-01 como Implementada en el backlog

## Objetivo
Actualizar únicamente el campo "Estado" de EPIC-01 en `docs/execution/01-product-backlog.md` de "Descompuesta" a "Implementada", sin tocar ningún otro campo ni alcance del backlog.

## Contexto
`docs/execution/01-product-backlog.md` registra a EPIC-01 con estado "Descompuesta" (ya tenía historias definidas antes de este plan de implementación). Esta tarea refleja que, tras T25, el estado real avanzó de "descompuesta en historias" a "implementada y verificada".

## Justificación
Es la señal formal, dentro de la propia documentación de ejecución, de que EPIC-02 puede empezar sin que su equipo necesite resolver ninguna duda de infraestructura pendiente (`docs/execution/06-calidad/definition-of-done.md`, criterio de DoD específico de EPIC-01: "EPIC-02 puede empezar sin que su equipo necesite tomar ninguna decisión de infraestructura que debiera haberse resuelto aquí").

## Entradas
- Confirmación de T25 (checklist final completo).

## Salidas esperadas
- Una única celda modificada en la tabla de `docs/execution/01-product-backlog.md`: el campo "Estado" de la fila `EPIC-01`.

## Dependencias
- T25 completada.

## Archivos que probablemente serán creados o modificados
- `docs/execution/01-product-backlog.md` (una celda de una tabla existente — no se añaden ni eliminan filas, no se amplía el backlog)

## Riesgos específicos
- Aprovechar esta tarea para "mientras tanto" ajustar otros campos del backlog (prioridad, complejidad, dependencias de otras épicas) — fuera de alcance explícito; esta tarea toca exactamente un campo, de una fila, y nada más.

## Acceptance Criteria
- [ ] Given `docs/execution/01-product-backlog.md`, when se localiza la fila de `EPIC-01`, then su columna "Estado" pasa de "Descompuesta" a "Implementada".
- [ ] Given el resto de la tabla, when se compara antes y después de esta tarea, then ninguna otra celda cambió.

## Definition of Done
- El cambio aplicado exclusivamente al campo indicado, confirmado con un diff mínimo de una línea/celda.

## Estrategia de pruebas
No aplica — es una actualización de documentación, no de código.

## Validación manual
`git diff docs/execution/01-product-backlog.md` (en el momento en que se decida confirmar el cambio) debe mostrar exclusivamente la modificación de esa celda.

## Rollback
Revertir el campo "Estado" a "Descompuesta" si, tras revisión posterior, se determina que T25 no cubrió algo necesario — reabrir el epic no es un fracaso del plan, es exactamente para lo que existe un campo de estado explícito.

## Artefactos esperados
`docs/execution/01-product-backlog.md` actualizado en el campo correspondiente.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T26)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md`
- Backlog: `docs/execution/01-product-backlog.md`
- Siguiente paso: `docs/execution/04-orden-implementacion/secuencia-implementacion.md` (habilita el inicio de EPIC-02)
