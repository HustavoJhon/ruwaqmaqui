# T17 · Actualizar `.env.example` y el esquema Zod de variables de entorno

> **Nota (auditoría del 2026-12-05):** en la máquina de desarrollo actual no existe `.env` en la raíz, así que el «`.env` actual» del Contexto no se puede usar como referencia. Las variables se deducen del código: `DATABASE_URL`, `PORT`, `NODE_ENV`, `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` (lista `passThroughEnv` de `turbo.json`), más `TEST_DATABASE_URL` para las pruebas de integración (D8). Depende de T14b además de T15.

## Resultado (2026-12-13)

AC verificados en la [sesión 021](../../development/sessions/2026-12-13-session-021.md). Detalle operativo: `docs/implementation/RUNBOOKS/configuration.md`.

- [x] **(1) Sin una variable obligatoria, `apps/api` no arranca y dice cuál falta.**
  - `apps/api/src/env.ts` llama a `loadServerEnv()` y es el primer import de `main.ts`, así que la validación ocurre antes de cargar `auth` o `db` y antes de escuchar.
  - Si algo falla, el proceso termina con exit ≠ 0 y un `EnvError` que enumera todas las variables a corregir, sin sus valores.
  - Lo comprueba `apps/api/src/env.test.ts`, que arranca `bun src/main.ts` real: sin ninguna variable, sin cada una de las tres obligatorias, `mysql://`, secreto corto, secreto por defecto y `PORT` inválido. En ningún caso aparece `Server running` ni el valor recibido.
  - Validación manual: `bun --env-file=../../.env src/main.ts` sin `.env` falla nombrando `DATABASE_URL`, `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL`. Con las variables definidas arranca, responde 200 y registra un usuario en PostgreSQL 18.7.
- [x] **(2) `.env.example` declara exactamente las variables que se usan.**
  - Declara `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PORT` y `NODE_ENV`, más `TEST_DATABASE_URL` comentada porque es solo para pruebas.
  - `packages/config/src/env-example.test.ts` falla si `.env.example` y el esquema no declaran las mismas variables.
  - En `grep process.env` ya no queda ningún acceso del runtime fuera de `packages/config`. Las excepciones documentadas son `drizzle.config.ts` (herramienta: `db:generate` debe funcionar sin URL), `TEST_DATABASE_URL` en `@ruwaqmaqui/db/testing` (misma regla de URL más el filtro de host local) y las pruebas que preparan el entorno de un subproceso.
- [x] **(3) `.env.example` no contiene credenciales reales.**
  - `DATABASE_URL=postgres://user:password@localhost:5432/ruwaqmaqui` (la de la especificación) y `BETTER_AUTH_SECRET` vacío, así que copiado tal cual no arranca.
  - La prueba comprueba que los únicos credenciales son los marcadores `user`/`password`, que no aparece el secreto por defecto de Better Auth y que no hay ninguna cadena hexadecimal larga.
  - `.gitignore` excluye `.env` y `.env.*`, salvo `.env.example`. No se ha creado ningún `.env` local.

Decisiones:
- **Mínimo de `BETTER_AUTH_SECRET`: 32 caracteres.** La especificación no fija cifra; es lo que recomienda Better Auth 1.6. Además se rechaza expresamente el secreto por defecto de Better Auth, que tiene 39 caracteres.
- **`BETTER_AUTH_URL`** solo admite `http(s)://` y sin credenciales.
- **`DATABASE_URL`** solo admite `postgres://` o `postgresql://` con host. Se rechazan `mysql://`, `http://`, rutas de SQLite y URLs mal formadas.
- **Opcionales:** `PORT` (1–65535, por defecto 3000) y `NODE_ENV` (`development`/`test`/`production`, por defecto `development`).
- **Una sola definición por regla.** `packages/db` usa `loadDatabaseEnv()` y `packages/auth` usa `loadAuthEnv()`, que pasa `secret` y `baseURL` explícitos a `betterAuth()`. Sin valores por defecto inseguros, Better Auth nunca llega a usar su secreto predeterminado, y desaparece el aviso `Base URL is not set` pendiente desde T14b.
- **Importar no conecta:** postgres.js sigue siendo perezoso y `checkDatabaseConnection()` sigue comprobando PostgreSQL al arrancar (T15).
- **Dependencia:** `zod` ^4.4.3 en `packages/config`, la misma versión mayor que usan Better Auth y `@hono/zod-validator`.

Pruebas:

| Paquete | Sin infraestructura | Con PostgreSQL 18.7 |
|---|---|---|
| `packages/config` | 35 pass | 35 pass |
| `packages/db` | 46 pass / 17 skip | 62 pass |
| `packages/auth` | 6 pass / 7 skip | 11 pass |
| `apps/api` | 13 pass / 11 skip | 22 pass |

Las mutaciones comprobadas también fallan las pruebas: quitar la validación de `auth` hace fallar 5 de las 6, y mover el import de `./env` detrás de `auth`/`db` hace fallar la prueba de arranque sin variables.

Commits: `e70dff3`, `925995f`, `f066321`, `5187380`, `eb20de4`, `c3bde37`, `b5a3c2d`, `581f757`, `9e0a0b2`, `c96980e`, `1f1b3a8`, `5919d80`.

> **Nota (2026-12-13, [sesión 024](../../development/sessions/2026-12-13-session-024.md)):** en `e70dff3` y `925995f`, `turbo run test` falla, comprobado en worktrees aislados. El script `test` de `packages/config` llegó antes que sus pruebas, y `bun test` sin archivos de prueba sale con código 1. Desde `f066321` pasa. No se reescribe el historial: al hacer `git bisect`, salta esos dos commits con `git bisect skip`. En HEAD, todo paquete con script `test` tiene pruebas.

## Objetivo
Crear `.env.example` (inexistente hasta ahora, hallazgo ya señalado en la auditoría técnica original como fricción de onboarding) y un esquema Zod centralizado en `packages/config` que valide todas las variables de entorno al arranque, incluyendo la nueva `DATABASE_URL` de PostgreSQL.

## Contexto
El `.env` actual del proyecto solo contiene `DATABASE_URL=./data/sqlite.db`, `PORT=3000`, `NODE_ENV=development` — y nunca existió un `.env.example` versionado, pese a que `.gitignore` excluye `.env` correctamente. `docs/architecture/07-convenciones/nombres.md` ya fija la convención (`MAYUSCULA_CON_GUIONES_BAJOS`, prefijadas por módulo cuando aplica) y exige validación centralizada, "nunca leídas con `process.env.X` disperso por el código".

## Justificación
Sin `.env.example`, cualquier desarrollador nuevo (humano o agente) no tiene forma de saber qué variables necesita sin leer el código fuente completo — fricción de onboarding ya identificada. Sin el esquema Zod, un despliegue sin una variable requerida falla de forma ambigua en tiempo de ejecución en vez de fallar explícitamente al arranque.

## Entradas
- `.env` actual (no versionado, de referencia local).
- La nueva `DATABASE_URL` de PostgreSQL (formato de conexión, no el valor real).
- Convención ya fijada en `docs/architecture/07-convenciones/nombres.md`.

## Salidas esperadas
- `.env.example` versionado con todas las variables necesarias y valores de ejemplo no sensibles (`DATABASE_URL=postgres://user:password@localhost:5432/ruwaqmaqui`, `PORT=3000`, `NODE_ENV=development`).
- Esquema Zod en `packages/config` que valida todas las variables al arranque de `apps/api`, fallando explícitamente si falta alguna.

## Dependencias
- T15 completada (se conoce la forma final de `DATABASE_URL` para PostgreSQL).

## Archivos que probablemente serán creados o modificados
- `.env.example` (nuevo)
- `packages/config/src/env.ts` (o equivalente) con el esquema Zod
- `apps/api` (punto de arranque, invoca la validación del esquema antes de levantar el servidor)

## Riesgos específicos
- Riesgo ya señalado en el Implementation Plan (§3): que durante las pruebas de esta tarea se genere una cadena de conexión real y quede expuesta en `.env.example` o en algún commit — `.env.example` debe contener únicamente valores de ejemplo no funcionales, nunca una credencial real, ni siquiera de un entorno de prueba.

## Acceptance Criteria
- [ ] Given `apps/api`, when arranca sin una variable de entorno requerida definida, then falla explícitamente al inicio con un mensaje claro de qué variable falta — no falla de forma ambigua más adelante en tiempo de ejecución.
- [ ] Given `.env.example`, when se compara contra las variables realmente usadas en el código (`grep` de `process.env`/acceso al esquema), then no falta ninguna ni sobra ninguna.
- [ ] Given `.env.example`, when se inspecciona su contenido, then no contiene ningún valor real de credencial, solo ejemplos claramente no funcionales.

## Definition of Done
- `.env.example` versionado y completo.
- Esquema Zod validando el arranque de `apps/api`, con prueba negativa explícita (arranque sin una variable requerida) verificada.

## Estrategia de pruebas
Prueba unitaria o de integración simple: arrancar la aplicación con una variable de entorno requerida ausente y confirmar el fallo explícito y descriptivo.

## Validación manual
Eliminar temporalmente `DATABASE_URL` del entorno local, intentar arrancar `apps/api`, confirmar el mensaje de error explícito; restaurar la variable y confirmar arranque normal.

## Rollback
Eliminar `.env.example` y el esquema de validación — la aplicación vuelve a arrancar sin validación explícita de variables de entorno (regresión aceptable solo como rollback de emergencia, no como estado deseado).

## Artefactos esperados
`.env.example` versionado; esquema Zod de variables de entorno en `packages/config`, validando el arranque de la aplicación.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T17; §3, riesgo de exposición de secretos)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/07-convenciones/nombres.md` (variables de entorno)
