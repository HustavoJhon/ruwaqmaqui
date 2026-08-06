# EPIC-11 · Notifications transaccionales

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Must · **Complejidad agregada:** S
**Dependencias:** EPIC-09, EPIC-05
**Objetivo de negocio:** una notificación es un mensaje del sistema generado por una política ante un evento relevante — nunca escrita manualmente (`DOM §03`). Sin esto, ni el comprador ni el artesano tienen visibilidad del estado de lo que les importa.
**Trazabilidad:** `DOM §04(Notifications)` `DOM §05(reacciones a PedidoConfirmado)`

## Features

### FEAT-11.1 · Notificaciones de Pedido

#### US-11.1.1 · Notificar cambios de estado del Pedido al comprador
Como comprador, quiero recibir notificación por email cuando mi Pedido cambia de estado, para no tener que revisar manualmente.

**Criterios de aceptación**
- Given un Pedido que cambia a "En preparación", "Enviado" o "Entregado", when el cambio ocurre, then recibo un email con el estado y, si aplica, el número de seguimiento.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-09
**Trazabilidad:** `DOM §05(Fase 5, políticas de notificación)`

#### US-11.1.2 · Notificar nuevo Pedido al artesano
Como artesano, quiero recibir notificación cuando tengo un nuevo Pedido, para poder atenderlo a tiempo.

**Criterios de aceptación**
- Given un Pedido confirmado sobre uno de mis Productos, when se confirma, then recibo notificación inmediata con los detalles necesarios para prepararlo.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-09
**Trazabilidad:** `DOM §05(PedidoConfirmado → Notifications)`

### FEAT-11.2 · Notificaciones de verificación

#### US-11.2.1 · Notificar resultado de solicitud de Verificación
Como artesano, quiero recibir notificación del resultado de mi solicitud de Verificación con motivo explícito, para saber qué corregir si fue rechazada.

**Criterios de aceptación**
- Given una decisión de Verificación (Nivel 1 o 2), when se toma, then recibo notificación con el resultado y, si es rechazo, el motivo y la ruta de apelación (`GOV §01`).

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-05
**Trazabilidad:** `GOV §06(Transparencia individual)`

## Checklist técnico (EPIC-11)

- [ ] Proveedor de email transaccional configurado con plantillas versionadas (no strings sueltos en el código)
- [ ] Cola/reintentos básicos para envíos fallidos (no se pierde una notificación silenciosamente)

## Checklist QA (EPIC-11)

- [ ] Cada transición de estado de Pedido definida en `EPIC-09` dispara la notificación correspondiente, sin omisiones
- [ ] Una notificación de rechazo de verificación siempre incluye motivo legible, no solo un código de error
