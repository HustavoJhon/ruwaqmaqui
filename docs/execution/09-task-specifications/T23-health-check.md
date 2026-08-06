# T23 · Implementar el endpoint `/health`

## Objetivo
Implementar un endpoint `/health` en `apps/api` que reporte el estado de la conexión a PostgreSQL, usando el logger estructurado de T22 para registrar cualquier fallo detectado durante la verificación.

## Contexto
El servidor Hono actual no tiene ningún endpoint de salud — solo expone `/api/auth/**` (delegado a Better Auth) y, en producción, sirve estáticos. `ARQ §15` fija la necesidad de "health checks por módulo... agregados en un endpoint raíz para orquestadores"; en el alcance de EPIC-01, esto se limita a un único health check general de `apps/api` que verifica su dependencia crítica (la base de datos) — el health check por módulo individual es una capacidad que madura con cada módulo real (EPIC-02 en adelante).

## Justificación
Sin `/health`, no hay forma automatizada de saber si el servidor está realmente operativo (más allá de responder a cualquier petición) — necesario tanto para el propio equipo como, más adelante, para cualquier orquestador de despliegue.

## Entradas
- Conexión a PostgreSQL de T15.
- Logger estructurado de T22.

## Salidas esperadas
- Endpoint `GET /health` que responde `200` con un cuerpo indicando el estado de sus dependencias críticas cuando todo está operativo, y un código de error apropiado (ej. `503`) cuando la base de datos no responde.

## Dependencias
- T22 completada.

## Archivos que probablemente serán creados o modificados
- `apps/api/src/main.ts` (o un router dedicado, ej. `apps/api/src/health.ts`) — nueva ruta `/health`

## Riesgos específicos
- Riesgo ya señalado en el Implementation Plan (§3): "el health check reporta 'sano' incluso con la base de datos caída, dando una falsa señal de disponibilidad" — la verificación debe ejecutar una consulta real y mínima contra PostgreSQL (ej. `SELECT 1`), no solo confirmar que la variable de conexión existe o que el proceso está corriendo.

## Acceptance Criteria
- [ ] Given PostgreSQL disponible, when se solicita `GET /health`, then responde `200` con un cuerpo que indica explícitamente que la base de datos está accesible.
- [ ] Given la conexión a PostgreSQL fallando (verificado formalmente en T24), when se solicita `GET /health`, then responde con un código de error explícito, no `200`.
- [ ] Given una petición a `/health`, when se procesa, then no requiere autenticación (debe ser accesible para verificación externa sin credenciales).

## Definition of Done
- Endpoint implementado, ejecutando una verificación real de la base de datos, no una comprobación superficial.

## Estrategia de pruebas
Prueba de integración: una prueba automatizada que solicita `/health` con la base de datos disponible (espera `200`) y, si el entorno de prueba lo permite, con la conexión interrumpida (espera código de error) — esta segunda parte se verifica formalmente en T24 si no se automatiza aquí.

## Validación manual
`curl http://localhost:3000/health` con el servidor y la base de datos corriendo, confirmando `200` y el cuerpo esperado.

## Rollback
Eliminar la ruta `/health` — sin impacto en el resto de la aplicación, dado que ningún otro componente depende todavía de su existencia dentro del alcance de EPIC-01.

## Artefactos esperados
Endpoint `/health` funcional en `apps/api`.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T23; §3, riesgo de falso positivo de salud)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.4.1)
- Arquitectura: `docs/architecture/06-apis/apis-publicas-esperadas.md`
