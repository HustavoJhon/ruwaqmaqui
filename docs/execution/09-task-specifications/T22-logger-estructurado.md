# T22 · Añadir logger estructurado en `apps/api`

## Estado (2026-12-13): aprobada, 3/3 AC

Sesión [029](../../development/sessions/2026-12-13-session-029.md). La especificación cita `src/server/index.ts`; el archivo real es `apps/api/src/main.ts` («o equivalente»).

**Decisión:** módulo propio mínimo en `apps/api/src/logger.ts`, sin dependencias nuevas ni paquete compartido.
- Basta con JSON por línea, redacción y errores serializados; añadir pino no aportaba nada necesario a EPIC-01.
- Si un módulo de EPIC-02 lo necesita, se evaluará moverlo a `packages/` frente a `estructura-fisica.md`.

**Implementación** (commits `a87a5d6`, `832f075`, `fd6b2ed`, `9571b22`, `eb13dd8`):
- **`logger.ts`:**
  - una línea JSON por registro, con `level`, `time` (ISO 8601) y `msg` primero;
  - `debug`/`info`/`warn` a stdout y `error`/`fatal` a stderr, con escritura síncrona para que un `fatal` llegue antes de `process.exit`;
  - solo valores primitivos; para los errores, tipo, mensaje, stack, código y causa (hasta 3 niveles); para las peticiones, solo método y ruta, sin query, cabeceras, cookies ni cuerpo.
- **Redacción:**
  - valores de `DATABASE_URL`, `TEST_DATABASE_URL` (completas y su contraseña) y `BETTER_AUTH_SECRET`;
  - credenciales de cualquier URL (`//***@`);
  - campos con nombre sensible (`password`, `secret`, `token`, `cookie`, `authorization`, `apiKey`, `credential`, `databaseUrl`).
- **`runtime.ts`:** se importa antes que `./env`. En el proceso del servidor, `uncaughtException` y `unhandledRejection` generan un único registro `fatal` y la salida con código 1. También cubre el `EnvError` de configuración.
- **`errors.ts`:** `app.onError` registra el error con la petición y devuelve un 500 genérico (`{"error":"Internal Server Error"}`); las `HTTPException` se devuelven tal cual. La opción `error` de `Bun.serve` cubre lo que Hono vuelve a lanzar (valores que no son `Error`).
- **`main.ts`:**
  - sin `console.log` ni la supresión `eslint-disable-next-line no-console`;
  - el registro `Servidor iniciado` solo se emite con `import.meta.main`, cuando el puerto ya está abierto;
  - la caída de PostgreSQL al arrancar se registra como `fatal`;
  - el servidor arranca con `Bun.serve` explícito: el servidor automático de un `export default { fetch }` imprimía `Started development server: …` en texto plano. `app` se exporta para las pruebas.

**AC1, demostrado.** Arranque real con PostgreSQL 18.7 desechable:
- stdout: `{"level":"info","time":"…","msg":"Servidor iniciado","port":39130,"url":"http://localhost:39130/"}`, sin otras líneas;
- `GET /api/auth/ok` → 200; `SIGTERM` → exit 0;
- en `apps/api` no queda ninguna supresión de lint;
- `auth.http.test.ts` exige un registro de arranque JSON por cada arranque real, y `env.test.ts` que no haya ninguno cuando el arranque falla.

**AC2, demostrado.**
- **Error HTTP simulado** en un servidor real con la `app` de `main.ts`:
  - respuesta `500 {"error":"Internal Server Error"}`;
  - stderr: `level: error` con `err` (`TypeError`, mensaje y stack), `time` y `req: {method: "GET", path: "/api/__sim-error"}`;
  - ni la query (`token=…`), ni `authorization`, ni la cookie aparecen en la salida.
- **PostgreSQL detenido al arrancar:** exit 1 y un único `fatal`, «No se pudo iniciar: PostgreSQL no disponible», con `err.message` `No se pudo conectar a PostgreSQL (127.0.0.1:55499/ruwaqmaqui_test): ECONNREFUSED …` y causa `ECONNREFUSED`.
- **Configuración inválida:** exit 1 y un único `fatal` con `event: uncaughtException` y `err.type: EnvError`.
- **Secretos:** en ninguna salida aparecen la contraseña de la base, el secreto de Better Auth ni los tokens de prueba, y toda la salida es JSON.

**AC3, demostrado.** Ninguna ocurrencia de `console` en `apps/api`, pruebas incluidas, y ninguna supresión de lint. Fuera de `apps/api` solo hay `console.log` dentro de cadenas que las pruebas de `packages/db` y `packages/auth` ejecutan en un subproceso para leer su salida.

**Pruebas:** 25 nuevas.
- `logger.test.ts`: 14.
- `runtime.test.ts`: 3.
- `errors.test.ts`: 7.
- `main.test.ts`: 1.
- `env.test.ts`: ahora exige registros JSON y `STARTUP_MESSAGE` en lugar de `Server running`, que ya no se emite.

Mutaciones detectadas: 8 en el logger, 5 en arranque y errores fatales, y 5 en el tratamiento de errores HTTP. Con PostgreSQL y `CI=true`: 193 pruebas, 0 fallos y 0 omitidas.

**Pendiente, fuera de T22:** Better Auth escribe sus propios avisos en texto plano por consola (p. ej. `WARN [Better Auth]: Invalid password` al fallar un login). No sale de código de `apps/api`. Redirigirlo al logger exige configurar la opción `logger` de Better Auth en `packages/auth`, y queda como decisión pendiente. `auth.http.test.ts` solo admite esas líneas como excepción explícita.

## Objetivo
Reemplazar los `console.log` sueltos del servidor (incluyendo el de arranque ya presente en `src/server/index.ts`, marcado con `// eslint-disable-next-line no-console` en el código original) por un logger estructurado en formato JSON.

## Contexto
El servidor actual solo tiene un `console.log` de arranque (`Server running on http://localhost:${port}`), con una supresión explícita de la regla de lint `no-console` (que en `oxlint.json` está configurada como `"warn"`, no `"error"`). No hay ningún logging de errores no controlados ni de eventos operativos — hallazgo ya señalado en la Arquitectura Técnica (`ARQ §15`) y en la auditoría original.

## Justificación
Sin logs estructurados, cualquier incidente en producción se depura a ciegas. Es prerrequisito directo de T23 (el health check necesita poder registrar el estado de sus dependencias de forma consistente) y de toda la observabilidad futura del proyecto (`ARQ §15`, OpenTelemetry desde Fase 0 según la arquitectura, aunque la instrumentación completa de OTel es de una fase posterior — esta tarea cubre solo el logging estructurado mínimo de EPIC-01).

## Entradas
- `apps/api` (post-T05/T15, con conexión a PostgreSQL ya funcional).
- Regla `no-console` ya presente en `oxlint.json`.

## Salidas esperadas
- Un logger estructurado (librería ligera compatible con Bun, a elegir en el momento de implementación) integrado en `apps/api`.
- Todo `console.log`/`console.error` reemplazado por llamadas al logger, con el arranque del servidor y cualquier error no controlado registrados en formato JSON.

## Dependencias
- T05 completada (código en `apps/api`) y T15 completada (conexión a Postgres disponible para que el logger pueda, más adelante, reportar su estado en T23).

## Archivos que probablemente serán creados o modificados
- `apps/api/src/main.ts` (o equivalente) — reemplazo del `console.log` de arranque
- Nuevo módulo de logging, posiblemente en `packages/core` si se decide compartirlo entre `apps/api` y futuros módulos, o local a `apps/api` si se mantiene acotado (decisión de implementación menor, no arquitectónica — no introduce un nuevo package sin haberlo evaluado contra `docs/architecture/01-repositorio/estructura-fisica.md`)

## Riesgos específicos
- Introducir un logger sin estructura consistente de campos (por ejemplo, un mensaje de texto libre en vez de un objeto JSON con campos nombrados) reduce el valor de "estructurado" a solo "más verboso" — verificar explícitamente que la salida es JSON parseable, no solo texto con más contexto.

## Acceptance Criteria
- [x] Given `apps/api` arrancando, when se observa su salida, then el mensaje de arranque es un objeto JSON estructurado (no texto plano), sin necesidad de la supresión de lint `no-console` que existía antes.
- [x] Given un error no controlado en el servidor, when ocurre, then se registra en el mismo formato estructurado, con suficiente contexto para depurarlo (tipo de error, momento, request asociada si aplica).
- [x] Given el código completo de `apps/api`, when se busca `console.log`/`console.error` directo, then no queda ninguna ocurrencia fuera del propio logger.

## Definition of Done
- Ningún `console.log`/`console.error` suelto en `apps/api`.
- Logger estructurado funcional, verificado con al menos un caso de arranque y un caso de error simulado.

## Estrategia de pruebas
Prueba manual/unitaria simple: forzar un error controlado en un entorno de prueba y confirmar que se registra correctamente en formato estructurado.

## Validación manual
Arrancar `apps/api` y confirmar visualmente que la salida es JSON; provocar un error deliberado (ej. desconectar la base de datos) y confirmar que se registra con el mismo formato.

## Rollback
Revertir a los `console.log` originales — regresión aceptable solo como rollback de emergencia, no como estado deseado, dado que reintroduce el hallazgo ya señalado en la auditoría original.

## Artefactos esperados
Logger estructurado integrado en `apps/api`, sin residuos de `console.log`/`console.error` sueltos.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T22; §9, depende de T05 y T15)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.4.1)
- Arquitectura: `docs/architecture/01-repositorio/estructura-fisica.md` (paquetes vs. módulos)
