# T23 · Implementar el endpoint `/health`

## Estado (2026-12-14): aprobada, 3/3 AC

Sesión [030](../../development/sessions/2026-12-14-session-030.md). Commits `fb1dfa5` y `7413543`.

**Implementación:** `apps/api/src/health.ts`, registrado en `main.ts` como `GET /health`.
- **Ubicación:** fuera de `/api` (ADR-0006), antes de CORS, de Better Auth y de los estáticos de producción.
- **Comprobación:** reutiliza `checkDatabaseConnection()` de `@ruwaqmaqui/db`, que ejecuta `select 1` con el pool del runtime. Sin dependencias nuevas.
- **Respuestas:**
  - `200 {"status":"ok","checks":{"database":"ok"}}`;
  - `503 {"status":"error","checks":{"database":"unavailable"}}` si la consulta falla o no responde en 2 s (`HEALTH_TIMEOUT_MS`);
  - siempre con `Cache-Control: no-store`.
- **Sin datos internos:** el cuerpo nunca incluye host, usuario, URL, consulta ni error. El motivo de un 503 se registra con el logger de T22 (`warn`, «Health check: PostgreSQL no disponible», con `err` y `req`).
- **Documentación del contrato:** `RUNBOOKS/local-development.md`.

**AC1, demostrado.**
- `bun src/main.ts` con PostgreSQL 18.7 desechable: `GET /health` → `200 {"status":"ok","checks":{"database":"ok"}}`.
- `auth.http.test.ts` lo comprueba contra el servidor real.
- `health.test.ts` lo comprueba con `select 1` real.

**AC2, demostrado** (la verificación formal de la degradación es el gate T24, que sigue pendiente).
- Con el contenedor detenido, el mismo proceso respondió `503 {"status":"error","checks":{"database":"unavailable"}}` en 6 ms, dos veces, con un `warn` JSON por petición (`ECONNREFUSED`).
- Al reiniciar el contenedor, `200` sin reiniciar la API.
- **Automatizado:**
  - `main.test.ts`: cliente real de `@ruwaqmaqui/db` contra un puerto cerrado → 503;
  - unitarias: fallo, fallo síncrono, tiempo agotado (50 ms) y recuperación.

**AC3, demostrado.**
- `curl` sin cookies ni cabeceras → 200.
- `main.test.ts`: con un `Origin` ajeno no hay 401, 403 ni cabecera CORS.
- La ruta no pasa por Better Auth.

**Pruebas:** 13 nuevas.
- `health.test.ts`: 10, una con PostgreSQL real.
- `main.test.ts`: 2.
- `auth.http.test.ts`: 1.

Las 8 mutaciones aplicadas se detectaron:
- sin consulta real;
- 503 → 200;
- detalle del error en la respuesta;
- sin tiempo máximo;
- fallo sin registro;
- sin `no-store`;
- ruta no registrada;
- `main` sin consulta real.

Con PostgreSQL y `CI=true`: 206 pruebas, 0 fallos y 0 omitidas. En la validación real no aparecieron la contraseña de la base ni el secreto en ninguna respuesta ni log.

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
- [x] Given PostgreSQL disponible, when se solicita `GET /health`, then responde `200` con un cuerpo que indica explícitamente que la base de datos está accesible.
- [x] Given la conexión a PostgreSQL fallando (verificado formalmente en T24), when se solicita `GET /health`, then responde con un código de error explícito, no `200`.
- [x] Given una petición a `/health`, when se procesa, then no requiere autenticación (debe ser accesible para verificación externa sin credenciales).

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
