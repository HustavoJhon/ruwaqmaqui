# Riesgos Técnicos (Fase 0 + Fase 1)

Distintos de los riesgos de producto/negocio/operación ya documentados en la serie estratégica (`DOM §14`, `BIZ §doc11`, `GOV §09`). Estos son específicos de la ejecución técnica de este plan.

| Riesgo | Épica afectada | Probabilidad | Impacto | Mitigación |
|---|---|---|---|---|
| Migración de SQLite a PostgreSQL introduce regresiones en el esquema de auth ya funcional | EPIC-01 | Media | Alto | Migrar en un entorno aislado primero, con suite de pruebas de auth existente corriendo antes de tocar producción |
| Cobertura real de la pasarela de pago con split payments no confirmada para el mercado de lanzamiento | EPIC-09 | Alta | Crítico | Validar con el proveedor **antes** de comenzar EPIC-09, no durante — ya señalado como riesgo de negocio en `BIZ §doc13` |
| Condición de carrera de inventario en compras simultáneas del último stock | EPIC-09 | Media | Medio | Bloqueo optimista o transacción a nivel de base de datos al confirmar el Pedido, no solo al agregar al carrito |
| Estado de Verificación (Nivel 2) no expuesto correctamente a Catalog, permitiendo publicar sin verificación por un descuido de integración | EPIC-05 ↔ EPIC-08 | Media | Alto | Prueba de integración explícita entre ambos módulos, no solo pruebas unitarias aisladas |
| Bitácora de auditoría (EPIC-06) implementada como una tabla más, sin protección real contra `UPDATE`/`DELETE` | EPIC-06 | Media | Alto | Verificar a nivel de permisos de base de datos, no solo a nivel de código de aplicación |
| Notificaciones transaccionales perdidas silenciosamente por fallo del proveedor de email | EPIC-11 | Media | Medio | Cola con reintentos y alerta ante fallos persistentes, no solo "fire and forget" |
| Content Authoring y Catalog desarrollados en paralelo divergen en su modelo de referencia mutua (relación opcional mal implementada en un lado) | EPIC-07 ↔ EPIC-08 | Media | Medio | Definir el contrato de la relación opcional antes de empezar ambas épicas en paralelo, no durante |
| CI/CD configurado tarde, permitiendo que código sin tests llegue a etapas avanzadas del MVP | EPIC-01 | Baja si se respeta el orden de este plan | Alto | EPIC-01 es explícitamente el Bloque 1 — no debe saltarse ni posponerse por presión de mostrar avance de producto |
