# T25 · Ejecutar el checklist técnico y QA final de EPIC-01

## Objetivo
Ejecutar íntegramente el Checklist técnico (§5) y el Checklist QA (§6) del Implementation Plan de EPIC-01 como validación final consolidada, antes de marcar la épica como Implementada (T26).

## Contexto
Los cinco gates de bloque (T07, T18, T21, T24, y la propia T10 dentro del Bloque 1) ya verificaron cada pieza por separado. Esta tarea es la única verificación que mira a EPIC-01 como un todo integrado — la validación end-to-end descrita en el Implementation Plan (§4): levantar el entorno completo desde cero en una máquina o contenedor limpio.

## Justificación
`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§7) es explícito: "EPIC-01 es la base de las 13 épicas restantes de Fase 0-1; un ítem pendiente aquí se propaga como riesgo a todas ellas". Ninguna épica posterior debería heredar una duda no resuelta de esta.

## Entradas
- Todos los gates T07, T10, T18, T21, T24 ya verificados individualmente.
- El propio Checklist técnico y QA del Implementation Plan (§5, §6).

## Salidas esperadas
- Los 12 ítems del Checklist técnico marcados como verificados, no solo implementados.
- Los 6 ítems del Checklist QA marcados como verificados.
- La validación end-to-end (`bun install && bun run build && bun run dev` en un entorno limpio) ejecutada y documentada.

## Dependencias
- T07, T10, T18, T21, T24 completadas (todos los gates de bloque).

## Archivos que probablemente serán creados o modificados
Ninguno de forma directa — esta tarea es de verificación consolidada. Si algún ítem del checklist revela un defecto no capturado por los gates individuales, su corrección se aplica a la tarea original correspondiente, no como trabajo nuevo de T25.

## Riesgos específicos
- Marcar el checklist como completo basándose en que "los gates individuales ya pasaron" sin ejecutar la validación end-to-end en un entorno realmente limpio — un entorno de desarrollo con historial de configuración manual acumulada puede ocultar un paso de setup no documentado que solo aparece al clonar en limpio.

## Acceptance Criteria
- [ ] Given un entorno completamente nuevo (máquina limpia o contenedor sin configuración previa), when se clona el repositorio y se ejecuta `bun install && bun run build && bun run dev`, then el entorno completo funciona sin ningún paso manual no documentado.
- [ ] Given ese mismo entorno, when se ejecuta el flujo de auth completo contra PostgreSQL, then funciona igual que en T14.
- [ ] Given el pipeline de CI, when se revisa su último estado en la rama de trabajo, then está en verde.
- [ ] Given `/health`, when se solicita en el entorno limpio, then responde `200` correctamente.
- [ ] Given los 12 ítems del Checklist técnico y los 6 del Checklist QA del Implementation Plan, when se revisan uno por uno, then todos están marcados como verificados con evidencia, no solo como "hecho" de memoria.

## Definition of Done
- Los 18 ítems combinados de ambos checklists verificados.
- La validación end-to-end documentada como ejecutada con éxito en un entorno limpio.

## Estrategia de pruebas
Ejecución completa de la suite de pruebas acumulada de EPIC-01 (las que se hayan ido creando en T07, T14, T20-T21, T23-T24) en el entorno limpio de esta tarea, no solo en el entorno de desarrollo original.

## Validación manual
Aprovisionar un contenedor o máquina virtual sin ningún rastro del trabajo de desarrollo previo, clonar el repositorio desde el control de versiones, y repetir manualmente cada validación manual ya descrita en T07, T10, T14, T18, T21, T24, en secuencia, sobre este entorno nuevo.

## Rollback
No aplica — si esta validación consolidada revela un defecto, el rollback ocurre a nivel de la tarea específica que lo originó, no de T25 en sí misma.

## Artefactos esperados
Registro (aunque sea informal, ej. una nota de cierre) de que los 18 ítems de ambos checklists fueron verificados explícitamente, con la validación end-to-end confirmada en un entorno limpio.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T25; §4, validación end-to-end; §5, §6, §7)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (checklists técnico y QA propios de la épica)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md`, `docs/architecture/09-migraciones/estrategia-migraciones.md`
