# EPIC-12 · Trust & Safety mínimo

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** M
**Dependencias:** EPIC-09, EPIC-06
**Objetivo de negocio:** dependencia oculta identificada en la revisión crítica del Blueprint (`BP §10`): no se puede operar Commerce real sin ningún proceso de disputas o fraude, aunque sea mínimo y manual. Es prerrequisito de lanzamiento, no una mejora posterior.
**Trazabilidad:** `GOV §02(Trust & Safety)` `GOV §04(Disputas)` `BP §05` `BP §09`

## Features

### FEAT-12.1 · Reporte y disputa

#### US-12.1.1 · Reportar un problema con un Pedido
Como comprador, quiero reportar un problema con un Pedido para abrir una disputa, para buscar una solución cuando algo salió mal.

**Criterios de aceptación**
- Given un Pedido "Entregado" o en curso, when reporto un problema con motivo y evidencia, then se crea una Disputa vinculada al Pedido y notificada al Artesano (`GOV §04`).

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** EPIC-09
**Trazabilidad:** `GOV §04(Artesano ↔ Cliente)`

#### US-12.1.2 · Investigar y resolver disputas Artesano↔Cliente
Como Trust & Safety, quiero un proceso manual para investigar y resolver disputas Artesano↔Cliente dentro de los plazos definidos en el Governance Bible, para cumplir la promesa de resolución del proyecto.

**Criterios de aceptación**
- Given una Disputa abierta, when se resuelve, then ambas partes reciben la decisión con motivo, dentro del plazo de 5+5 días definido en `GOV §04`.
- Given una resolución, when el afectado no está de acuerdo, then puede apelar según el proceso de `GOV §01`.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-12.1.1, EPIC-06
**Trazabilidad:** `GOV §04` `GOV §08(Operación)`

### FEAT-12.2 · Fraude básico

#### US-12.2.1 · Señales mínimas de patrones sospechosos de pago
Como Trust & Safety, quiero señales mínimas de patrones sospechosos de pago (contracargos repetidos, discrepancia de volumen), para investigar fraude potencial antes de que escale.

**Criterios de aceptación**
- Given un patrón definido como sospechoso (a especificar con el proveedor de pago elegido), when ocurre, then se genera una alerta visible en el panel de Trust & Safety (`EPIC-14`).

**Complejidad:** M · **Prioridad:** Should · **Dependencias:** EPIC-09
**Trazabilidad:** `GOV §02(caso Fraude financiero)`

## Checklist técnico (EPIC-12)

- [ ] Modelo de `Dispute` vinculado a `Order`, con estado propio (Abierta/En revisión/Resuelta/Apelada)
- [ ] Todas las acciones de Trust & Safety pasan por el registro de auditoría de `EPIC-06`

## Checklist QA (EPIC-12)

- [ ] Una Disputa abierta notifica correctamente a ambas partes involucradas
- [ ] El plazo de resolución es visible tanto para Trust & Safety como para las partes en disputa
- [ ] Una resolución de Disputa queda registrada en auditoría con motivo explícito
