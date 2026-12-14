# T24 · Gate — verificar degradación controlada de `/health`

## Estado (2026-12-14): aprobada, 3/3 AC

Sesión [031](../../development/sessions/2026-12-14-session-031.md). CI `49405446810` en verde.

**Código.** La spec preveía una verificación pura, pero la sesión encontró dos defectos reales fuera de la lógica de `/health` (T23 no cambia). Se corrigen en esta tarea, sin dependencias nuevas, reintentos ni reconexiones manuales: el pool de postgres.js ya reconecta solo.

- **Secretos en los logs durante la caída.** Better Auth imprimía en stderr, en texto plano, el error de Drizzle con la consulta SQL y sus parámetros: el token de sesión y el email.
  - `d27f0d5`: el logger de T22 serializa los errores de consulta sin mensaje SQL, parámetros ni stack. Conserva el tipo, el código y la causa (`ECONNREFUSED`).
  - `1707849`: `packages/auth` envía los registros de Better Auth a un destino que sanea el mensaje (`logger.log`). Con `onAPIError.throw`, los errores no controlados llegan a `app.onError` en lugar del `console.error` interno del router.
  - `ce0f8df`: `apps/api` registra esos avisos con su logger JSON, así que desaparece la excepción de texto plano que T22 dejó pendiente.
- **Base que acepta conexiones pero no responde.** Una operación de Better Auth encadena dos consultas, y con `connect_timeout: 10` tardaba unos 20 s. Superaba el `idleTimeout` de 10 s de `Bun.serve`, que cortaba la petición y escribía una línea en texto plano.
  - `d8c34db`: `CONNECT_TIMEOUT_SECONDS = 3`. El fallo llega como un 500 controlado en unos 6 s.
  - Se conserva el límite de 2 s de `/health`.
- **Gate automatizado y reproducible:** `8881010` añade `apps/api/src/resilience.http.test.ts`.
  - Lanza la API como proceso real y la conecta a PostgreSQL a través de un proxy TCP local que simula la caída: conexión rechazada, o base que no responde.
  - No necesita Docker ni servicios externos, y se ejecuta también en CI.

**AC1, demostrado.**

- Con el contenedor PostgreSQL 18.7 detenido (`docker stop`), el mismo proceso de la API respondió `503 {"status":"error","checks":{"database":"unavailable"}}` en 6 ms y 2 ms. No hubo timeout.
- Automatizado: 503 en menos de 1 s con la conexión rechazada, y 503 al cumplirse el límite de 2 s con una base que no responde.

**AC2, demostrado.** Cada fallo deja un registro JSON con contexto suficiente y sin secretos:

- `warn` «Health check: PostgreSQL no disponible», con `host:puerto/base` y el código `ECONNREFUSED`;
- `error` «Better Auth: INTERNAL_SERVER_ERROR» y «Error no controlado en una petición» con `req` (método y ruta) y la causa `ECONNREFUSED`.

**AC3, demostrado.**

- Con el contenedor de nuevo `healthy`, `/health` volvió a `200` con el mismo PID (213131) y la misma hora de inicio del proceso.
- Funcionaron también operaciones reales: la sesión previa (misma cookie y token), el inicio de sesión y un registro nuevo.

**Pruebas y validación:**

- Mutaciones: las 6 aplicadas se detectaron.
- Con PostgreSQL y `CI=true`: 218 pruebas, 0 fallos y 0 omitidas.
- Tras el cierre (`SIGTERM`, exit 0): 0 conexiones en `pg_stat_activity` y 0 sockets en el proxy.

## Objetivo

Confirmar, apagando deliberadamente la conexión a la base de datos en un entorno de prueba, que `/health` (T23) refleja correctamente el fallo — no que simplemente responde `200` porque el proceso del servidor sigue vivo.

## Contexto

Quinto y último gate de bloque del Implementation Plan antes del cierre general (T25). Mismo patrón que T07/T10/T21: ninguna verificación de "funciona en el caso feliz" se da por suficiente sin su contraparte de fallo deliberado.

## Justificación

Riesgo señalado explícitamente en el Implementation Plan (§3, mismo texto que en T23): un health check que no distingue entre "el proceso está vivo" y "el servicio es realmente operable" es peor que no tener health check, porque genera confianza falsa en un orquestador o en el propio equipo durante un incidente real.

## Entradas

- Endpoint `/health` de T23.
- Un entorno de prueba donde se pueda interrumpir la conexión a PostgreSQL de forma segura (sin afectar T11 ni ningún entorno real).

## Salidas esperadas

- Confirmación positiva de que `/health` responde con un código de error explícito cuando la base de datos no está disponible.
- Confirmación positiva de que, al restaurar la conexión, `/health` vuelve a responder `200` sin necesidad de reiniciar el proceso del servidor (recuperación, no solo detección).

## Dependencias

- T23 completada.

## Archivos que probablemente serán creados o modificados

Ninguno — tarea de verificación pura.

## Riesgos específicos

- Ejecutar esta prueba contra un entorno compartido o contra la instancia gestionada de T11 en vez de un entorno de prueba aislado — la interrupción de conexión debe practicarse siempre sobre PostgreSQL local (el mismo usado desde T14), nunca contra una instancia que otras personas puedan estar usando.

## Acceptance Criteria

- [x] Given `apps/api` corriendo con PostgreSQL local disponible, when se detiene el contenedor de PostgreSQL, then una solicitud subsecuente a `/health` responde con un código de error explícito (no `200`, no un timeout sin respuesta).
- [x] Given la base de datos caída, when se registra el evento, then el logger estructurado de T22 captura el fallo con contexto suficiente.
- [x] Given la base de datos restaurada, when se vuelve a solicitar `/health`, then responde `200` de nuevo sin necesidad de reiniciar `apps/api`.

## Definition of Done

- Los tres criterios de aceptación verificados en una sesión real, con evidencia (captura de las respuestas HTTP en ambos estados).

## Estrategia de pruebas

Prueba manual dirigida, complementaria a cualquier prueba automatizada ya cubierta en T23. Si el tiempo lo permite, se recomienda automatizar este caso como prueba de integración reutilizable para EPIC-02 en adelante, aunque no es obligatorio para cerrar este gate.

## Validación manual

1. Levantar `apps/api` con PostgreSQL local disponible; confirmar `/health` en `200`.
2. Detener el contenedor de PostgreSQL.
3. Solicitar `/health` de nuevo; confirmar código de error explícito.
4. Reiniciar el contenedor de PostgreSQL.
5. Solicitar `/health` una vez más; confirmar retorno a `200` sin reiniciar `apps/api`.

## Rollback

No aplica — si el gate falla, se vuelve a T23 para corregir la lógica de verificación del health check.

## Artefactos esperados

Ninguno nuevo — confirmación verificada de degradación y recuperación controladas.

## Referencias cruzadas

- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T24; §3, riesgo de falso positivo de salud)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.4.1)
- Arquitectura: `docs/architecture/06-apis/apis-publicas-esperadas.md`
