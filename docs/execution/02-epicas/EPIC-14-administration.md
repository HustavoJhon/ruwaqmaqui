# EPIC-14 · Administration mínima

**Fase:** 1 — MVP comercial y narrativo · **Prioridad:** Should · **Complejidad agregada:** S
**Dependencias:** EPIC-12, EPIC-13, EPIC-05
**Objetivo de negocio:** sin un panel operativo mínimo, el equipo interno no tiene visibilidad del estado de la plataforma — riesgo operativo ya señalado en el Governance Bible (`GOV §09`).
**Trazabilidad:** `GOV §01(Dirección de Operaciones)` `GOV §08(Operación)` `BP §04(journey Administrador)`

## Features

### FEAT-14.1 · Panel operativo básico

#### US-14.1.1 · Panel priorizado de pendientes
Como Administrador, quiero un panel que muestre solicitudes de verificación, reportes de contenido y disputas pendientes priorizados por severidad, para saber qué atender primero sin depender de orden cronológico.

**Criterios de aceptación**
- Given solicitudes/reportes/disputas pendientes de distintos módulos, when abro el panel, then se muestran agrupados y ordenados por severidad/riesgo, no solo por fecha de llegada (fricción identificada en `BP §04`).
- Given un ítem del panel, when lo abro, then accedo directamente a la acción correspondiente (aprobar verificación, resolver disputa, moderar contenido) sin navegar por múltiples pantallas.

**Complejidad:** M · **Prioridad:** Should · **Dependencias:** EPIC-05, EPIC-12, EPIC-13
**Trazabilidad:** `BP §04(fricción y oportunidad, journey Administrador)`

## Checklist técnico (EPIC-14)

- [ ] El panel consulta datos agregados de los tres módulos (Verificación, Disputas, Moderación) sin duplicar lógica de negocio — solo lectura y enlaces a las acciones reales
- [ ] Acceso restringido exclusivamente a roles internos (`EPIC-06`)

## Checklist QA (EPIC-14)

- [ ] Un caso de alta severidad (ej. fraude) aparece priorizado por encima de uno de baja severidad (ej. spam) aunque sea más reciente
- [ ] Ningún usuario sin rol interno puede acceder al panel, ni siquiera por URL directa
