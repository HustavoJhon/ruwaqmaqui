# EPIC-13 · Moderación básica

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** S
**Dependencias:** EPIC-07, EPIC-06
**Objetivo de negocio:** primera línea de defensa sobre el contenido narrativo (`EPIC-07`), separada de Trust & Safety (`GOV §01`) — casos de bajo riesgo y baja ambigüedad se resuelven aquí, sin escalar innecesariamente.
**Trazabilidad:** `GOV §02(Moderación de contenido)` `GOV §01(separación Moderación / Trust & Safety)`

## Features

### FEAT-13.1 · Reporte de contenido

#### US-13.1.1 · Reportar contenido que viola las normas
Como usuario, quiero reportar una Historia, Proceso o Producto que viole las normas, para contribuir a mantener la calidad de la plataforma.

**Criterios de aceptación**
- Given una pieza de contenido publicada, when la reporto con un motivo, then queda en cola de revisión de Moderación.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-07
**Trazabilidad:** `GOV §08(Operación, etapa Recepción)`

#### US-13.1.2 · Ocultar o remover contenido reportado
Como Moderador, quiero ocultar o remover contenido reportado con motivo, dejando registro de auditoría, para actuar sobre visibilidad sin editar el contenido de otros.

**Criterios de aceptación**
- Given un contenido reportado, when decido ocultarlo, then el autor recibe notificación con el motivo específico y la referencia a la norma violada (`GOV §06`).
- Given un caso ambiguo por contexto cultural, when se identifica como tal, then se marca para escalamiento futuro (el Consejo Cultural no existe todavía en Fase 1 — ver nota de riesgo en `05-riesgos/riesgos-funcionales.md`).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-13.1.1, EPIC-06
**Trazabilidad:** `GOV §02(caso Contenido ofensivo)` `GOV §10(dependencia con Consejo Cultural)`

## Checklist técnico (EPIC-13)

- [ ] Acción de ocultar/remover no borra el contenido a nivel de base de datos — cambia su visibilidad, preservando el registro (coherente con auditoría de `EPIC-06`)
- [ ] Cola de reportes visible y priorizable en el panel de `EPIC-14`

## Checklist QA (EPIC-13)

- [ ] Un contenido oculto por Moderación deja de ser visible públicamente pero sigue existiendo en el registro para auditoría
- [ ] El autor de un contenido moderado recibe notificación con motivo, nunca una remoción silenciosa
