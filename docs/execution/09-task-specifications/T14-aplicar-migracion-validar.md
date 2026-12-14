# T14 · Aplicar migración en entorno aislado y validar contra auth

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D2, D4, D5 y D8).** T14 se divide en dos tareas:

> - **T14a — Aplicar la migración (depende de T13; bloquea T15).** PostgreSQL desechable en un Compose independiente con `postgres:18-alpine` (D5; `docker-compose.yml` no se modifica). Se aplica con `db:migrate` y `drizzle-kit` usa el driver `postgres` (D4). AC: (1) la migración se aplica sin error y una segunda ejecución no hace nada; (2) tipos, `NOT NULL`, `UNIQUE`, FK `ON DELETE CASCADE` e índices coinciden con el esquema; (3) las pruebas de integración se omiten sin `TEST_DATABASE_URL` y nunca usan una URL real.
> - **T14b — Registro y login por HTTP (depende de T15).** Contra `apps/api` conectada a PostgreSQL: alta (`sign-up/email`), inicio de sesión, `get-session` con la cookie y cierre de sesión → 200; email duplicado → error controlado; contraseña incorrecta → 401; la sesión sigue válida tras reiniciar `apps/api`. **Sin correo de verificación ni comparación con SQLite** (el flujo nunca funcionó, ADR-0006). No se declara completada hasta probarla después de T15.
>
> Los AC originales de T14 quedan sustituidos por los de T14a y T14b. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Resultado de T14a (2026-12-13)

AC de T14a, verificados en la [sesión 018](../../development/sessions/2026-12-13-session-018.md) contra **PostgreSQL 18.7** (`compose.dev.yml`, proyecto desechable, solo `127.0.0.1`):

- [x] (1) La migración se aplica sin error y una segunda ejecución no hace nada.
  - Sobre una base vacía, `bun run db:migrate` termina con exit 0 y deja 1 fila en `drizzle.__drizzle_migrations`, con el SHA-256 del `.sql` y el `when` del journal.
  - La segunda ejecución termina con exit 0, sigue habiendo 1 fila y los OID de las tablas no cambian.
  - Una migración fallida no se registra y no deja cambios parciales: todo se aplica en una sola transacción.
- [x] (2) Tipos, `NOT NULL`, `UNIQUE`, FK `ON DELETE CASCADE` e índices coinciden con `identity.ts`.
  - Lo comprueban las consultas al catálogo y `packages/db/schema/identity.migration.test.ts`, que pasa 15/15.
  - La prueba detecta las 8 desviaciones inyectadas.
  - La cascada se comprueba también con datos, en una transacción revertida.
- [x] (3) Las pruebas de integración se omiten sin `TEST_DATABASE_URL` (16 omitidas) y rechazan cualquier host que no sea local. No leen `DATABASE_URL`.

Driver: `postgres` 3.4.11, en `packages/db` (D4).

Commits: `4b3032a`, `ce4d146`, `53b7808`.

Fuera de T14a: el runtime sigue en SQLite (T15) y la autenticación por HTTP sigue **pendiente** (T14b).

Limitación de `drizzle-kit` 0.31.10: los errores de conexión o de SQL terminan con exit 1 sin mensaje (ver `RUNBOOKS/migrations.md`).

## Resultado de T14b (2026-12-13)

AC de T14b, verificados en la [sesión 020](../../development/sessions/2026-12-13-session-020.md) por **HTTP real** contra `apps/api` (proceso propio) conectada a PostgreSQL 18.7 (`compose.dev.yml`). Lo cubre la suite `apps/api/src/auth.http.test.ts` (9 pruebas). Sin correo ni comparación con SQLite.

- [x] Alta (`POST /sign-up/email`) → 200, con cookie `HttpOnly; SameSite=Lax`. Crea 1 fila en `users`, 1 en `accounts` (`credential`, con hash) y 1 en `sessions`.
- [x] Inicio de sesión (`POST /sign-in/email`) → 200 y cookie nueva.
- [x] `GET /get-session` con esa cookie → 200, con su usuario y su sesión. Sin cookie → `null`.
- [x] Cierre de sesión (`POST /sign-out`) → 200 `{ success: true }`. La cookie queda expirada, la fila se borra y la cookie antigua ya no abre sesión.
- [x] Email duplicado → 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`, sin segunda fila ni cookie.
- [x] Contraseña incorrecta → 401 `INVALID_EMAIL_OR_PASSWORD`. Con un email desconocido, el mismo 401.
- [x] La sesión sigue válida tras reiniciar `apps/api`: `SIGTERM`, exit 0, API caída y proceso nuevo con otro PID; PostgreSQL sigue activo y `get-session` con la cookie anterior devuelve la misma sesión.

Seguridad, también comprobada:
- un usuario no ve ni revoca la sesión de otro;
- una cookie alterada o un token sin firma dan `null`;
- un `POST` con cookie sin `Origin` o con un `Origin` ajeno → 403;
- no aparecen contraseñas, el secreto ni la credencial de la base ni en las respuestas ni en los logs.

La configuración de Better Auth no se modificó: con `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` definidas en el entorno, el flujo funciona con los valores por defecto.

Commits: `6d62682`, `3333b7f`.

## Objetivo
Aplicar la migración generada en T13 contra una instancia de PostgreSQL local (vía Docker Compose, **no** la instancia gestionada de T11), y validar que el flujo de autenticación existente (registro, verificación de email, login) funciona igual que sobre SQLite.

## Contexto
El repositorio ya tiene `docker-compose.yml`, que puede extenderse con un servicio de PostgreSQL local para este propósito — no hace falta esperar a T11 para validar. Esta es la decisión de secuenciación explícita del Implementation Plan que saca a T11 de la ruta crítica (`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §2).

## Justificación
Cambiar de SQLite a PostgreSQL bajo el adaptador de Better Auth (`packages/auth`) es un cambio de driver, no solo de sintaxis SQL — este es el punto donde se descubriría cualquier incompatibilidad real entre el adaptador y el nuevo dialecto, antes de tocar la conexión de producción (T15).

## Entradas
- Migración generada en T13.
- Un contenedor de PostgreSQL local (extensión del `docker-compose.yml` existente o un contenedor efímero equivalente).
- El flujo de autenticación existente (`packages/auth`, tras reubicación de T05).

## Salidas esperadas
- Migración aplicada exitosamente contra Postgres local.
- Confirmación de que registro, verificación de email y login funcionan de extremo a extremo contra esa base de datos, con el mismo comportamiento que tenían sobre SQLite.

## Dependencias
- T13 completada. **No depende de T11** (ver Contexto).

## Archivos que probablemente serán creados o modificados
- Posible extensión temporal o permanente de `docker-compose.yml` (o un `docker-compose.override.yml` de desarrollo) añadiendo un servicio `postgres` local.
- Ningún archivo de esquema o migración se modifica en esta tarea — solo se aplican y se prueban.

## Riesgos específicos
- Riesgo ya señalado en el Implementation Plan (§3): "la migración de esquema pierde compatibilidad con el adaptador de Better Auth al cambiar de SQLite a Postgres" — mitigado precisamente por esta tarea, que existe para descubrirlo aquí y no en T15 o más tarde.
- Confundir esta base de datos de validación local con la instancia real de T11 — deben mantenerse claramente separadas; esta tarea nunca escribe en la instancia gestionada.

## Acceptance Criteria
- [ ] Given un PostgreSQL local corriendo, when se aplica la migración de T13, then se ejecuta sin error.
- [ ] Given la base de datos migrada, when se ejecuta el flujo completo de registro de cuenta, then se comporta igual que sobre SQLite (cuenta creada, correo de verificación disparado).
- [ ] Given una cuenta registrada, when se verifica el email y se inicia sesión, then el flujo completo funciona sin diferencias de comportamiento respecto al estado anterior a EPIC-01.

## Definition of Done
- Migración validada contra Postgres local con el flujo de auth real ejecutado de extremo a extremo, no solo con una consulta SQL de prueba.

## Estrategia de pruebas
Prueba de integración manual (o automatizada si ya existe alguna base de test desde T07) ejecutando el flujo de auth completo contra la base de datos migrada.

## Validación manual
1. Levantar Postgres local vía Docker Compose.
2. Aplicar la migración de T13.
3. Ejecutar el flujo de registro → verificación → login desde `apps/web` contra `apps/api` apuntando a esta base de datos.
4. Confirmar que el comportamiento es idéntico al que tenía el proyecto antes de EPIC-01.

## Rollback
Destruir el contenedor de Postgres local y su volumen de datos — sin impacto en ningún entorno real, dado que esta tarea opera exclusivamente sobre infraestructura efímera de validación.

## Artefactos esperados
Confirmación verificada de migración aplicada y flujo de auth funcional sobre PostgreSQL — sin artefacto de archivo permanente más allá de la posible extensión de `docker-compose.yml` para desarrollo local.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T14; §2, la clave de por qué T11 no bloquea; §3, riesgo de compatibilidad con Better Auth)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
