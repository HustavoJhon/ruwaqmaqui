# EPIC-05 · Provenance & Trust — Niveles 1-2

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-03
**Objetivo de negocio:** la autenticidad se verifica, no se asume (`DOM §02`, principio 7). Sin esta épica, Catalog no tiene ninguna base de confianza sobre la cual publicar productos — es un prerrequisito de negocio, no solo técnico, para abrir comercio (`BIZ §doc4`).
**Trazabilidad:** `DOM §04(Provenance & Trust)` `GOV §03(Verificación)` `BIZ §doc4`

## Features

### FEAT-05.1 · Verificación de identidad (Nivel 1)

#### US-05.1.1 · Solicitar verificación de identidad
Como artesano, quiero solicitar verificación de identidad con documento válido, para poder crear una Tienda.

**Criterios de aceptación**
- Given un Perfil de Artesano creado, when solicito verificación adjuntando documento de identidad, then la solicitud queda en estado "pendiente" visible para Trust & Safety.
- Given una solicitud pendiente, when la consulto, then veo su estado actual sin ambigüedad.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-03
**Trazabilidad:** `GOV §03(Nivel 1)`

#### US-05.1.2 · Revisar solicitudes de verificación de identidad
Como Trust & Safety, quiero revisar solicitudes de verificación de identidad con criterios objetivos, para aprobar o rechazar de forma consistente.

**Criterios de aceptación**
- Given una solicitud pendiente, when la reviso, then puedo aprobarla (pasa a Nivel 1) o rechazarla con motivo explícito.
- Given un rechazo, when se notifica al artesano, then incluye la ruta de apelación definida en `GOV §01`.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-05.1.1, EPIC-06
**Trazabilidad:** `GOV §01` `GOV §03`

### FEAT-05.2 · Verificación de origen (Nivel 2)

#### US-05.2.1 · Presentar evidencia de práctica del oficio
Como artesano, quiero presentar evidencia de mi práctica del oficio (fotos/video del proceso, testimonio), para obtener la insignia de Origen Verificado.

**Criterios de aceptación**
- Given Verificación Nivel 1 aprobada, when presento evidencia de práctica del oficio, then la solicitud de Nivel 2 queda pendiente de revisión.
- Given una solicitud de Nivel 2 sin Nivel 1 previo, when se intenta enviar, then se bloquea con mensaje explicativo (no se puede saltar de nivel).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-05.1.2
**Trazabilidad:** `GOV §03(Nivel 2)`

#### US-05.2.2 · Aprobar o rechazar Verificación Nivel 2
Como Trust & Safety, quiero aprobar o rechazar solicitudes de Nivel 2 con motivo explícito y ruta de apelación, para mantener consistencia y transparencia en el proceso.

**Criterios de aceptación**
- Given una solicitud de Nivel 2, when la apruebo, then el Perfil del Artesano muestra la insignia "Origen Verificado" y queda habilitado para publicar Productos (`EPIC-08`).
- Given una solicitud de Nivel 2, when la rechazo, then el artesano recibe el motivo y puede volver a solicitarla tras corregir la evidencia.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-05.2.1
**Trazabilidad:** `GOV §02(Productos falsificados)` `GOV §03`

## Checklist técnico (EPIC-05)

- [ ] Estado de verificación consultable por otros módulos (Catalog debe poder leer si un Artesano tiene Nivel 2) — dependencia técnica con `ARQ` señalada en `GOV §10`
- [ ] Evidencia de verificación almacenada de forma segura, no pública por defecto
- [ ] Registro de auditoría de cada decisión de verificación (EPIC-06)

## Checklist QA (EPIC-05)

- [ ] No es posible publicar un Producto sin Verificación Nivel 2 (prueba negativa explícita)
- [ ] Un rechazo de verificación siempre incluye motivo y ruta de apelación visibles al artesano
- [ ] No se puede solicitar Nivel 2 sin tener Nivel 1 aprobado
