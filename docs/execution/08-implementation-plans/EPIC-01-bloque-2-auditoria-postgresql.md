# EPIC-01 · Bloque 2 — Auditoría previa de PostgreSQL (T11–T18)

> **Estado: Auditoría. Nada aprobado ni ejecutado.** Redactada en la sesión 015 (`2026-12-05-session-015.md`, 2026-12-05). No cambia el estado de ninguna Task Spec, ni de ADR-0006, ni del tracker. Las decisiones de §6 esperan al product owner. Todo lo que aquí figura como "verificado" se comprobó contra el código y las dependencias instaladas, no contra la documentación.

> **Actualización 2026-12-05:** el product owner aprobó D1–D8 tal como se recomiendan en §6, con D7 **aplazada** (no rechazada). Quedan registradas en [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución y en las Task Specs afectadas. El resto de este documento se conserva como la auditoría original.

> **Actualización 2026-12-17:** D7 se resolvió con la aprobación de D7.1–D7.8 (Neon, `aws-sa-east-1` provisional, solo staging): ver [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7». T11 sigue sin provisionar.

## 1. Estado real (verificado)

| Pieza                  | Estado                                                                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Versiones (`bun.lock`) | `drizzle-orm` 0.45.2, `drizzle-kit` 0.31.10, `better-auth` 1.6.23, `hono` 4.12.27, Bun 1.3.14. Declaradas **solo en el `package.json` raíz**: `packages/db` y `packages/auth` no declaran sus propias dependencias externas    |
| Conexión               | `packages/db/src/index.ts`: `drizzle-orm/bun-sqlite` + `bun:sqlite`, `PRAGMA journal_mode = WAL`. Si no hay `DATABASE_URL`, usa `data/sqlite.db` (resuelto respecto al archivo). La conexión se abre **al importar** el módulo |
| Esquema                | `packages/db/src/schema.ts` (`sqlite-core`): `users`, `sessions`, `accounts` y `verifications`. Fechas como `text`/`integer`, FK sin `onDelete`                                                                                |
| Migraciones            | `drizzle/0000_even_vulture.sql` + `meta/` en la **raíz**, dialecto `sqlite`. No hay script `db:migrate`, solo `db:generate`, `db:push` y `db:studio`                                                                           |
| `drizzle.config.ts`    | Raíz: `schema: ./packages/db/src/schema.ts`, `out: ./drizzle`, `dialect: "sqlite"`                                                                                                                                             |
| Better Auth            | `packages/auth/src/auth.ts`: `drizzleAdapter(db, { provider: "sqlite", schema: {user: users, …} })`, `emailAndPassword.enabled`. **No configura** `secret`, `baseURL`, envío de correo ni `requireEmailVerification`           |
| Consumidores           | Solo `apps/api` (vía `@ruwaqmaqui/auth`). `apps/api/src/main.test.ts` fija `DATABASE_URL=":memory:"`, un valor **exclusivo de SQLite**                                                                                         |
| Entorno                | No hay `.env` ni `.env.example` en la raíz. `apps/api` arranca con `--env-file=../../.env`                                                                                                                                     |
| Docker                 | `docker-compose.yml`: solo el servicio `app` con SQLite en un volumen. El `Dockerfile` arranca `src/server/index.ts`, que ya no existe (discrepancia conocida; fuera de alcance)                                               |
| Máquina                | Docker 29.10.1, Podman 6.2.1 y `psql` 18.7 disponibles. `drizzle-orm` incluye `pg-core`, `postgres-js`, `node-postgres`, `bun-sql` y `pglite`                                                                                  |

### Esquema actual frente al que exige Better Auth 1.6.23

Salida de `getAuthTables({ emailAndPassword: { enabled: true } })` de la versión instalada:

| Tabla           | Falta respecto a Better Auth                                                                                                                        | Difiere                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `users`         | `image`                                                                                                                                             | `name` es opcional (Better Auth lo exige); `created_at` y `updated_at` son `text` (deben ser fechas) |
| `sessions`      | `token` (único), `created_at`, `updated_at`, `ip_address`, `user_agent`                                                                             | `expires_at` es `integer` sin modo fecha; FK sin `onDelete: cascade`                                 |
| `accounts`      | `password`, `access_token`, `refresh_token`, `id_token`, `access_token_expires_at`, `refresh_token_expires_at`, `scope`, `created_at`, `updated_at` | FK sin `onDelete: cascade`                                                                           |
| `verifications` | `created_at`, `updated_at`                                                                                                                          | `expires_at` es `integer`                                                                            |

Esto confirma, con la versión instalada, el defecto 3 de ADR-0006 (el alta falla con `FAILED_TO_CREATE_USER`).

## 2. Discrepancias entre la documentación y el código

1. **T12 dice `dialect: "postgres"`.** El valor que acepta `drizzle-kit` 0.31 es **`"postgresql"`**. El proveedor del adaptador de Better Auth es **`"pg"`**.
2. **T12 describe un `drizzle.config.ts` desfasado** (`./src/server/db/schema.ts`). El real apunta a `packages/db/src/schema.ts`.
3. **Ubicación del esquema:** T12 pide "un único archivo de auth" en `packages/db/schema/`. `RUNBOOKS/database.md` lista `packages/db/schema/identity.ts`. `estrategia-migraciones.md` pide un archivo por módulo.
4. **Directorio de migraciones:** T13 dice "directorio de migraciones de `packages/db`", pero hoy están en `drizzle/` en la raíz, con un `_journal.json` de dialecto `sqlite`. `drizzle-kit` no puede mezclar dialectos en el mismo `out`.
5. **T14 valida el flujo de autenticación contra PostgreSQL antes de T15**, pero hasta T15 el código de la aplicación sigue conectado a SQLite. Sin el driver, la app no puede ejecutar el flujo contra Postgres.
6. **T14 AC2 y AC3** piden "igual que sobre SQLite" y un "correo de verificación disparado". El flujo nunca funcionó (ADR-0006) y no hay envío de correo configurado.
7. **T17 dice que el `.env` actual contiene `DATABASE_URL=./data/sqlite.db`.** En esta máquina no existe `.env`.
8. **T11 y T12 citan `ARQ §06`/`§18` (ADR-002)**, que no están en el repositorio (Q-001). La elección del proveedor gestionado no se puede comprobar contra su fuente.
9. **`drizzle-kit` necesita un driver de Postgres instalado** (`pg`, `postgres` o `@electric-sql/pglite`) para `push`, `migrate` y `studio`. Ninguno está instalado. T18 lo da por hecho.
10. **ADR-0006 sigue diciendo "Task Specs nuevas … Propuestas"**, aunque T07a ya se aprobó y ejecutó. No se modifica aquí.

## 3. Auditoría de T11

- **Qué exige:** una instancia de PostgreSQL **gestionada** (Neon, Supabase, RDS o Cloud SQL) para un entorno no local, con las credenciales fuera del repositorio. No toca código.
- **Qué no es:** la base de datos local de desarrollo y pruebas. Esa es Postgres en Docker (T14).
- **Reutilizable / adaptable:** no aplica; T11 no toca código.
- **Impacto en Drizzle y Better Auth:** ninguno directo. Solo cambia el valor de `DATABASE_URL` en el corte final, que T17 valida.
- **Dependencias:** ninguna. **No bloquea T12–T18**, solo el corte a staging o producción y la casilla del checklist del epic (§5 del plan).
- **Riesgos:**
  - Elegir el proveedor sin la fuente ARQ.
  - Región.
  - Coste y cuenta, que son decisiones del product owner.
  - TLS obligatorio (`sslmode=require`), que el driver de T15 debe soportar.
  - Límites de conexiones en los planes gratuitos (pooler).
- **AC verificables en local:** ninguno de los tres. Requieren cuenta externa. Lo único que se puede preparar en local es el comando `psql "$DATABASE_URL" -c "SELECT 1;"` (ya está en la spec).
- **Recomendación:** dejar T11 aparcada hasta que el product owner elija proveedor y cuenta. No es requisito para empezar.

## 4. Auditoría de T12 (y del resto del bloque que arrastra)

| Pieza actual                            | Reutilizable | Adaptación necesaria                                                                                                                                                                                                                                                 |
| --------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nombres de tabla y columna (snake_case) | Sí           | —                                                                                                                                                                                                                                                                    |
| `id` `text` (Better Auth genera el id)  | Sí           | Conservar `text`; no aplicar ULID (T16 lo excluye expresamente)                                                                                                                                                                                                      |
| Esquema `sqlite-core`                   | No           | Reescribir con `pg-core`: `boolean`, `timestamp(…, { withTimezone: true })`, `defaultNow()`, `onDelete: "cascade"`, `token` único y todas las columnas de la tabla de §1. Índices en `sessions.user_id` y `accounts.user_id` (Postgres no indexa las FK por sí solo) |
| `drizzle.config.ts`                     | La forma     | `dialect: "postgresql"`, el `schema` nuevo, `out` nuevo y `dbCredentials.url` **sin fallback a SQLite**                                                                                                                                                              |
| Conexión `bun:sqlite`                   | No           | T15: driver de Postgres; `:memory:` en el test deja de valer                                                                                                                                                                                                         |
| `drizzleAdapter` de Better Auth         | Sí           | `provider: "pg"` (debe cambiar a la vez que el driver, en T15)                                                                                                                                                                                                       |
| Migración SQLite                        | No           | Queda en el historial de Git; no puede convivir en el mismo `out`                                                                                                                                                                                                    |

**Riesgo principal de secuencia:** entre T12 y T15, el esquema es de Postgres y la conexión sigue siendo SQLite. `tsc` probablemente siga pasando, pero el runtime queda incoherente. Hoy no se nota, porque ningún endpoint usa la base de datos (`/api/auth/ok` no la toca), pero ese estado intermedio no debe publicarse como "funcionando".

## 5. ADR-0006: decisiones aprobadas y propuestas pendientes

**Ya aprobado (no se reabre):** separar AC2 en AC2a/AC2b; no aceptar la "equivalencia con el estado previo"; T07a (aprobada y ejecutada en sesiones posteriores).

**Pendiente de aprobación.** Ninguna se marca aquí como aprobada.

### E1 · T12: esquema compatible con Better Auth

- **Problema:** el esquema no tiene las columnas que Better Auth necesita y el alta falla (§1).
- **Efecto en el código:** reescribe `schema.ts` entero, que T12 ya iba a reescribir para Postgres. Sin efecto en `apps/web`.
- **Consecuencias arquitectónicas:** las tablas de identidad quedan definidas por Better Auth, y su forma la dicta la versión de la librería. Una subida de versión de `better-auth` puede exigir migraciones (expand/contract).
- **Alternativas:**
  - (a) hacerlo en T12 (la propuesta);
  - (b) migrar ahora el esquema tal cual y adaptarlo en EPIC-02: dos migraciones y una ventana con el alta rota;
  - (c) generarlo con `@better-auth/cli generate`: herramienta nueva, no instalada.
- **Recomendación: aprobar con modificaciones:**
  - Escribir el esquema a mano con `pg-core`, sin CLI nueva.
  - Añadir un test que compare el esquema con `getAuthTables()` de la versión instalada, para detectar cualquier deriva en futuras actualizaciones.
  - Corregir el literal `"postgresql"`.
  - Fijar la ubicación del archivo (D3).
- **AC de T12 a actualizar:**
  - AC1: `dialect: "postgresql"`.
  - AC2: además de `email_verified` en `boolean`, todas las fechas en `timestamptz`.
  - **AC nuevo:** cobertura de todos los campos `required` de Better Auth 1.6.23, `token` único y FK `ON DELETE CASCADE`.

### E2 · T14: validar registro y login sobre PostgreSQL

- **Problema:** AC2 y AC3 de T14 asumen una paridad con SQLite que nunca existió y un correo de verificación que nunca se configuró.
- **Efecto en el código:** ninguno directo. Cambia qué se prueba y cuándo.
- **Consecuencias arquitectónicas:** el envío de correo pasa de forma explícita a EPIC-02 o Notifications; EPIC-01 deja de prometerlo.
- **Alternativas:**
  - (a) sustituir AC2 y AC3 por altas e inicios de sesión verificados por HTTP contra Postgres, sin correo (la propuesta);
  - (b) configurar ya un `sendVerificationEmail` falso o de consola: es funcionalidad nueva de EPIC-02;
  - (c) dejar T14 en "aplicar la migración" y mover toda la validación de autenticación a EPIC-02.
- **Recomendación: aprobar con modificación de secuencia.** Partir T14 en dos:
  - **T14a**, antes de T15: aplicar la migración en un Postgres local e íntegro.
  - **T14b**, después de T15: alta, login, sesión y cierre de sesión por HTTP sobre Postgres, sin correo, con pruebas automatizadas.

  Así se resuelve la discrepancia 5.

- **AC de T14 a actualizar:** AC2 y AC3 se reescriben. Se elimina "correo de verificación disparado" y "igual que sobre SQLite". Se añaden: error con email duplicado, 401 con contraseña incorrecta y sesión válida tras reiniciar `apps/api`.

### E3 · CORS a EPIC-02 (US-02.2.1)

- **Problema:** el riesgo latente de `cors()` sin orígenes.
- **Efecto en el bloque PostgreSQL:** ninguno.
- **Recomendación: aprobar** (sigue fuera de EPIC-01). Las pruebas de T14b deben hacerse por el proxy de Vite o desde el mismo origen, para no depender de CORS.

### E4 · Task Spec nueva de EPIC-02: formularios, cliente de autenticación y pruebas de integración

- **Problema:** `/login` y `/register` no hacen nada.
- **Efecto en el bloque PostgreSQL:** ninguno. T14b prueba la API, no la web.
- **Recomendación: aprobar** como trabajo de EPIC-02, que se redactará con su plan. El AC "sin regresión perceptible para el usuario final" del checklist QA de EPIC-01 sigue siendo inverificable hasta entonces; conviene anotarlo en T25.

## 6. Decisiones que requieren aprobación

| #   | Decisión                                    | Opciones                                                                                                                              | Recomendación                                                                                                                                                                                 |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Enmienda E1 (T12)                           | Aprobar / con modificaciones / rechazar                                                                                               | Aprobar con las modificaciones de §5                                                                                                                                                          |
| D2  | Enmienda E2 (T14) y división en T14a/T14b   | Aprobar / con modificaciones / rechazar                                                                                               | Aprobar con la división                                                                                                                                                                       |
| D3  | Ubicación del esquema y de las migraciones  | `packages/db/schema/auth.ts` (texto de T12) o `identity.ts` (runbook); `out` en `packages/db/migrations` o en `drizzle/`              | `packages/db/schema/identity.ts` (las tablas pertenecen al módulo `identity`, lo que evita un renombrado en EPIC-02) y `packages/db/migrations/`. Retirar `drizzle/` del árbol (queda en Git) |
| D4  | Driver de Postgres (T15) y de `drizzle-kit` | `postgres` (postgres.js) · `pg` (node-postgres) · `bun-sql` (sin dependencia, pero `drizzle-kit` sigue necesitando `pg` o `postgres`) | **`postgres`**: una sola dependencia que sirve al runtime y a `drizzle-kit`, con soporte TLS para T11. Declararla en `packages/db/package.json`                                               |
| D5  | Postgres local                              | Ampliar `docker-compose.yml` (lleva el servicio `app` roto) · archivo nuevo solo con `postgres` · `docker run` efímero                | Archivo nuevo de desarrollo (por ejemplo, `compose.dev.yml`) solo con `postgres:18-alpine` (la imagen se fija por digest al ejecutar; coincide con `psql` 18 local). No toca el Dockerfile    |
| D6  | Script `db:migrate`                         | Añadirlo (`drizzle-kit migrate`) · aplicar solo con `db:push`                                                                         | Añadirlo en T13/T14a: el runbook prohíbe `db:push` con datos reales, y sin `migrate` no hay forma versionada de aplicar migraciones                                                           |
| D7  | T11: proveedor, región, cuenta y momento    | Neon · Supabase · RDS · Cloud SQL · aplazar                                                                                           | Aplazar hasta que el product owner decida (no bloquea nada)                                                                                                                                   |
| D8  | Tests que necesitan Postgres                | `bun test` con Postgres efímero · aplazar a T20                                                                                       | `bun test` (el runner actual; **sin resolver** la discrepancia con Vitest), que se salte las pruebas si no hay `TEST_DATABASE_URL`; CI lo incorpora en T20                                    |

## 7. Plan técnico (para cuando se apruebe; no ejecutado)

1. **T12 (con E1, D3):** `packages/db/schema/identity.ts` con `pg-core`. `schema.ts` pasa a reexportar o se elimina. `drizzle.config.ts` con `postgresql`, `out: ./packages/db/migrations` y `url: process.env.DATABASE_URL` obligatorio. Test de cobertura frente a `getAuthTables()`. Sin cambios de runtime.
2. **T13 (D6):** `bun run db:generate` → `0000_*.sql` de Postgres. Revisión campo por campo. Script `db:migrate`. Retirar `drizzle/`.
3. **T14a (D5):** `compose.dev.yml` con `postgres`. Aplicar con `db:migrate` y comprobar la integridad (§8, P3–P4).
4. **T15 (D4):** `packages/db/src/index.ts` con `drizzle-orm/postgres-js`, que **falla explícitamente** si falta `DATABASE_URL`. Exportar el cliente para poder cerrarlo. `provider: "pg"` en `packages/auth`. Ajustar `main.test.ts` (fuera `:memory:`). `grep` de `bun:sqlite` y `sqlite` sin resultados.
5. **T14b (E2):** pruebas HTTP de autenticación sobre Postgres (§8, P5–P7).
6. **T16:** independiente; puede ir en cualquier momento. `packages/core` ya existe.
7. **T17:** `.env.example` y esquema Zod (`DATABASE_URL`, `PORT`, `NODE_ENV`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`).
8. **T18:** gate de `db:studio`, `db:generate` y `db:push`, además de `db:migrate` si se aprueba D6.

Cada paso en commits pequeños, verificado en un clon limpio antes de cerrarlo.

## 8. Plan de pruebas (reproducible; nada se ejecutó)

**Entorno:** solo Postgres en un contenedor efímero o en el `compose.dev.yml` de D5, con usuario y contraseña desechables y un puerto aleatorio. `DATABASE_URL` se exporta **solo en el shell de la prueba**: nunca en `.env` ni con credenciales reales, y nunca contra T11 ni producción. Al terminar, el contenedor y el volumen se eliminan.

| #   | Área                           | Prueba                                                                                                                                                                                       | Resultado esperado                                               |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| P1  | Instalación                    | Levantar el contenedor; `pg_isready`; `psql "$DATABASE_URL" -c "SELECT version();"`                                                                                                          | Versión 18.x                                                     |
| P2  | Conexión y desconexión         | Script con `db.execute(sql\`select 1\`)`y después`client.end()`; el proceso termina solo. URL inválida o Postgres caído: `apps/api` falla al arrancar con un mensaje claro, sin colgarse     | Exit 0 / error explícito                                         |
| P3  | Migraciones                    | `db:generate` dos veces: la segunda dice "No schema changes". `db:migrate` dos veces sobre una base vacía: la segunda no hace nada (`__drizzle_migrations`)                                  | Idempotencia                                                     |
| P4  | Integridad del esquema         | Consultas a `information_schema.columns` y `pg_constraint`: tipos (`boolean`, `timestamptz`), `NOT NULL`, `UNIQUE(email)`, `UNIQUE(token)`, FK con `ON DELETE CASCADE`, índices en `user_id` | Coincide con el esquema TS                                       |
| P4b | Compatibilidad con Better Auth | Test que compara las columnas de `pg-core` con `getAuthTables()` de la versión instalada                                                                                                     | Sin campos requeridos ausentes                                   |
| P5  | Flujo de autenticación         | `POST /api/auth/sign-up/email`, `POST /sign-in/email`, `GET /get-session` con la cookie, `POST /sign-out`                                                                                    | 200 y filas en `users`, `accounts` (con `password`) y `sessions` |
| P6  | Casos negativos                | Email duplicado; contraseña incorrecta; sesión caducada o revocada                                                                                                                           | Error controlado / 401 / sin sesión                              |
| P7  | Persistencia                   | Reiniciar `apps/api`, y después el contenedor (con volumen): la sesión y el usuario siguen                                                                                                   | Datos intactos                                                   |
| P8  | Transacciones y restricciones  | `db.transaction` que lanza a mitad: sin filas. Insertar una sesión con `user_id` inexistente: rechazada. Borrar un usuario: cascada en `sessions` y `accounts`                               | Rollback / error de FK / cascada                                 |
| P9  | Integración automatizada       | P2–P8 como `bun test` que se salta sin `TEST_DATABASE_URL`, con limpieza por prueba (esquema o `TRUNCATE`)                                                                                   | Verde con Postgres; skip sin él                                  |
| P10 | Clon limpio                    | `git clone` → `bun install` → contenedor → `db:migrate` → `bun test` → `typecheck`/`lint`/`build` → bajar el contenedor; `git status` limpio y ningún `*.db` creado                          | Todo verde, sin restos                                           |

## 9. Riesgos y dependencias

- **R-A, estado intermedio (T12–T15):** esquema de Postgres con runtime de SQLite. Se mitiga ejecutando T12→T15 de forma seguida y sin dar el bloque por funcionando hasta T14b.
- **R-B, deriva de Better Auth:** una actualización cambia el esquema exigido. Lo cubre el test P4b.
- **R-C, conexión al importar:** `packages/db` conecta al importarse, lo que dificulta los tests y el cierre limpio. postgres.js conecta de forma perezosa, pero conviene exportar el cliente para cerrarlo.
- **R-D, sin `DATABASE_URL`:** desaparece el fallback a SQLite. Sin la variable, la API no arranca, y hoy no hay `.env`. T17 lo formaliza; T15 debe fallar con un mensaje claro.
- **R-E, secretos:** las credenciales de las pruebas solo en el shell. `.env.example` (T17) con valores no funcionales.
- **R-F, cache de Turborepo:** una migración nueva en `packages/db` invalida `db` → `auth` → `api` (comprobado en T10c). `drizzle.config.ts` está en la raíz y no forma parte de la clave de caché de ninguna tarea, pero tampoco lo usa `tsc`; volver a revisarlo si pasa a `packages/db`.
- **R-G, compose:** ampliar `docker-compose.yml` mezclaría la prueba con el `Dockerfile` roto. Por eso D5 propone un archivo aparte.

**Orden recomendado:** D1–D8 aprobadas → T12 → T13 → T14a → T15 → T14b → T17 → T18. T16 en cualquier momento. T11 en paralelo cuando se decida D7.

## 10. Bloqueos externos (no forman parte del bloque PostgreSQL)

| Bloqueo                     | Estado                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| SSH                         | `git push` falla (128): 53 commits de `dev` solo existen en local                                  |
| Bun en el shell por defecto | Sin activar (`mise use -g bun@1.3.14` pendiente); los commits fallan sin exportar `PATH`           |
| Q-006                       | Abierta: lint-staged solo para JS/TS                                                               |
| Vitest frente a `bun test`  | Sin resolver; los tests usan `bun test`                                                            |
| Dockerfile                  | `CMD` apunta a `src/server/index.ts`, que no existe                                                |
| Q-002                       | Abierta: `WORKFLOW.md` dice que Claude no hace commits; el product owner lo indica por instrucción |

## Archivos consultados

`docs/development/WORKFLOW.md`, `PROGRESS_TRACKER.md` y las sesiones 012–014; Task Specs T11–T18; `ADR-0006`; `decisions/README.md`; `09-migraciones/estrategia-migraciones.md`; `RUNBOOKS/database.md` y `migrations.md`; `EPIC-01-implementation-plan.md`; `EPIC-01-infraestructura-base.md` (US-01.2.x); `product/open-questions.md`. Código: `packages/db/{index.ts,package.json,src/*}`, `packages/auth/{index.ts,package.json,src/auth.ts}`, `apps/api/{package.json,src/main.ts,src/main.test.ts}`, `drizzle.config.ts`, `drizzle/`, `docker-compose.yml`, `Dockerfile`, `package.json`, `bun.lock`, `.gitignore`. Dependencias instaladas: tipos de `drizzle-kit` y del adaptador de Drizzle de `better-auth`, y `getAuthTables()` de `better-auth` 1.6.23.
