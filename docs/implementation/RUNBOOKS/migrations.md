# Runbook · Migraciones

## Generar una migración

```bash
bun run db:generate
```

Genera un archivo SQL nuevo en `packages/db/migrations/` (con su `meta/_journal.json` y snapshot) a partir del esquema actual de `packages/db/schema/`. No necesita `DATABASE_URL`. Si el esquema no cambió, responde "No schema changes" y no genera nada. Revisa el SQL generado manualmente antes de aplicarlo — nunca se aplica una migración sin haberla leído.

## Aplicar una migración

Mecanismo versionado (ADR-0006, D6):

```bash
DATABASE_URL=postgres://… bun run db:migrate
```

`db:migrate` ejecuta `drizzle-kit migrate`: aplica en orden las migraciones de `packages/db/migrations/` que aún no figuran en la tabla `__drizzle_migrations` de la base de datos. La URL solo sale de `DATABASE_URL`, sin valor por defecto. Si falta, el comando termina con error (`Either connection "url" or "host", "database" are required`). Usa el driver `postgres` (postgres.js 3.4, D4), declarado en `packages/db` desde T14a.

Una segunda ejecución sin migraciones nuevas no aplica nada. Todas las migraciones pendientes se aplican en **una sola transacción**: si una falla, no se registra ninguna y no quedan cambios parciales (comprobado en T14a).

### Errores de `db:migrate` (T18)

`drizzle-kit` 0.31.10 (y 0.31.11, comprobado) descarta el error de `migrate` y sale con código 1 mostrando solo `applying migrations...`. Desde T18 hay dos correcciones mínimas; Drizzle Kit sigue siendo quien aplica las migraciones:

- **Parche** `patches/drizzle-kit@0.31.10.patch` (`patchedDependencies` en `package.json`, aplicado por `bun install`). Solo cambia `MigrateProgress.render`, que ahora imprime `migrations failed:` con el mensaje, el código y la causa. Las credenciales de cualquier URL se ocultan con `//***@`. El código de salida sigue siendo 1.
- **`drizzle.config.ts`** valida `DATABASE_URL`, si está definida, con la regla de T17 (`postgresUrlCheck`). Si la URL está mal formada, drizzle-kit ya no imprime la URL con la contraseña en el _stack_, y `mysql://` se rechaza en lugar de que postgres.js conecte igualmente.

| Situación                  | Salida (exit 1 salvo indicación)                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| Sin `DATABASE_URL`         | `Either connection "url" or "host", "database" are required`                                            |
| URL mal formada            | `DATABASE_URL no es una URL válida: …`                                                                  |
| `mysql://`, `http://`…     | `DATABASE_URL debe usar postgres:// o postgresql://.`                                                   |
| Puerto cerrado             | `migrations failed: … cause: connect ECONNREFUSED 127.0.0.1:1 (ECONNREFUSED)`                           |
| Credenciales incorrectas   | `… cause: password authentication failed for user "…" (28P01)`                                          |
| Base inexistente           | `… cause: database "…" does not exist (3D000)`                                                          |
| Error SQL en una migración | `migrations failed: Failed query: <sentencia> … cause: <error> (<código>)`. Nada aplicado ni registrado |
| Pendientes / ya aplicadas  | exit 0, `migrations applied successfully!` (la segunda vez no aplica nada)                              |

`packages/db/src/migrate-cli.test.ts` lo comprueba con el script real: las cuatro primeras situaciones sin infraestructura y el resto con `TEST_DATABASE_URL`.

**Al actualizar `drizzle-kit`:** `bun install` falla si el parche ya no aplica. Comprueba si la versión nueva ya informa del error: si lo hace, retira el parche (`patchedDependencies` y `patches/`). Si no, regenéralo con `bun patch drizzle-kit`. En ambos casos, ejecuta `migrate-cli.test.ts`.

### PostgreSQL local y desechable

`compose.dev.yml` (D5) levanta `postgres:18-alpine`, fijado por digest, publicado solo en `127.0.0.1` (puerto `RUWAQMAQUI_PG_PORT`, por defecto 55432). No contiene credenciales: `POSTGRES_PASSWORD` se exporta en el shell y, si falta, Compose no arranca. `docker-compose.yml` no se usa para esto.

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"   # local y desechable
docker compose -f compose.dev.yml up -d --wait
export DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@127.0.0.1:55432/ruwaqmaqui_dev"
bun run db:migrate
docker compose -f compose.dev.yml down -v           # elimina contenedor y volumen
```

### Pruebas de integración de la migración

`packages/db/schema/identity.migration.test.ts` compara la base migrada con `identity.ts`:

- el registro en `__drizzle_migrations` (hash de cada archivo);
- las tablas, columnas, tipos, `NOT NULL` y valores por defecto;
- la PK, los UNIQUE, las FK con `ON DELETE` y los índices;
- las restricciones y cascadas sobre datos, dentro de una transacción revertida.

Se omiten sin `TEST_DATABASE_URL` y rechazan cualquier host que no sea local. No leen `DATABASE_URL`. La base debe estar migrada antes.

```bash
TEST_DATABASE_URL="$DATABASE_URL" bun --cwd=packages/db test
```

Desde T15 hay dos suites de integración más, con la misma protección (helper `packages/db/testing.ts`):

- `packages/db/src/index.test.ts`: conexión del runtime, consulta y cierre del pool;
- `packages/auth/src/auth.test.ts`: adaptador `pg` de Better Auth sobre las cuatro tablas. Borra sus filas al terminar.

```bash
TEST_DATABASE_URL="$DATABASE_URL" bun --cwd=packages/auth test
```

Desde T20, `turbo run test` transmite `TEST_DATABASE_URL` (`env` de la tarea `test` en `turbo.json`; forma parte del hash de caché, así que un resultado sin base no se reutiliza con base):

```bash
TEST_DATABASE_URL="$DATABASE_URL" bunx turbo run test --force
```

### Pruebas de integración en CI (ADR-0006 D8, T20)

Con `CI` definida (GitHub Actions pone `CI=true`) y distinta de `false`/`0`, `testDatabaseUrl()` **exige** `TEST_DATABASE_URL`: si falta, las suites de integración fallan con `TEST_DATABASE_URL es obligatoria en CI…` en lugar de omitirse. En local, sin `CI`, se siguen omitiendo. La URL debe ser local (`localhost`/`127.0.0.1`/`::1`), así que en CI el servicio PostgreSQL se publica en un puerto del runner; un job dentro de contenedor, que lo vería por el nombre `postgres`, sería rechazado.

El job `test` de `.github/workflows/ci.yml` (T19, preparado para T20) hace lo siguiente:

1. Servicio `postgres:18-alpine` (el mismo digest que `compose.dev.yml`) con `POSTGRES_USER` y `POSTGRES_DB` propios y una contraseña de arranque pública (`ci-bootstrap-only`). El primer paso la sustituye por una aleatoria (`openssl rand`), enmascarada con `::add-mask::`, antes de cualquier conexión, así que la de arranque deja de valer. Nunca se usan credenciales de T11 ni secretos.
2. Healthcheck del servicio (`pg_isready`), para que ninguna prueba empiece antes de que acepte conexiones.
3. `ports: ["5432:5432"]`. El job corre en el runner, no en un contenedor, y `TEST_DATABASE_URL=postgres://ruwaqmaqui:<aleatoria>@127.0.0.1:5432/ruwaqmaqui_test` se exporta vía `GITHUB_ENV`.
4. `DATABASE_URL="$TEST_DATABASE_URL" bun run db:migrate` antes de las pruebas (D6; nunca `db:push`).
5. `bunx turbo run test --affected`. GitHub pone `CI=true`, que Turbo transmite por defecto, y `turbo.json` transmite `TEST_DATABASE_URL`.
6. El servicio se destruye con el runner al terminar el job.

Ensayo local equivalente (verificado en T20, [sesión 024](../../development/sessions/2026-12-13-session-024.md)):

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"
docker compose -p ruwaqmaqui-ci -f compose.dev.yml up -d --wait
docker exec ruwaqmaqui-ci-postgres-1 psql -U ruwaqmaqui -d ruwaqmaqui_dev -c "create database ci_test"
export TEST_DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@127.0.0.1:55432/ci_test"
DATABASE_URL="$TEST_DATABASE_URL" bun run db:migrate
CI=true bunx turbo run test --force                     # ninguna prueba debe aparecer como skip
docker compose -p ruwaqmaqui-ci -f compose.dev.yml down -v
```

`db:push` aplica el esquema directo sin migraciones. Solo se usa en una base desechable, para iterar; nunca con datos reales.

La carpeta raíz `drizzle/` (migración SQLite) se retiró en T13; su historial queda en Git (`git show 3969eb5:drizzle/0000_even_vulture.sql`).

## Patrón expand/contract (obligatorio para cualquier cambio que pueda romper compatibilidad)

Ningún cambio de esquema que el código actualmente desplegado no pueda tolerar se hace en un solo paso.

1. **Expand** — añade la columna/tabla nueva sin tocar la anterior. El código viejo sigue funcionando sin cambios.
   ```sql
   ALTER TABLE products ADD COLUMN craft_term_id text;
   ```
2. **Migrar código** — despliega el código que usa la nueva columna, conviviendo temporalmente con la vieja.
3. **Contract** — una vez todo el tráfico usa la nueva estructura, elimina la columna vieja en una migración **separada**.
   ```sql
   ALTER TABLE products DROP COLUMN legacy_category;
   ```

**Nunca** se combinan los pasos 1 y 3 en el mismo despliegue.

## Nomenclatura

Los archivos de migración usan la convención automática de `drizzle-kit generate` — no se renombran manualmente. El commit que acompaña una migración referencia el módulo afectado (ej. `feat/catalog: agrega columna craft_term_id a products`).

## Qué nunca hacer

- Combinar una migración destructiva (`DROP`, `RENAME`) con el despliegue del código que la necesita.
- Aplicar `db:push` contra un entorno con datos reales sin revisar el diff de esquema primero.
- Modificar manualmente un archivo de migración ya generado y aplicado — si hace falta corregir algo, se genera una migración nueva.
- Tocar el esquema de un módulo del que no eres propietario (ver `RUNBOOKS/database.md`).

## Datos semilla

Cada módulo con datos iniciales necesarios (ej. `craft-taxonomy`) mantiene su script en `scripts/seed/<módulo>.ts`, versionado y reproducible.

## Referencias

- `docs/architecture/09-migraciones/estrategia-migraciones.md`
- `RUNBOOKS/rollback.md` (qué hacer si una migración ya aplicada causa un problema)

## Datos semilla (`db:seed`)

```bash
DATABASE_URL=postgres://… bun run db:seed
```

Carga el vocabulario inicial de `modules/craft-taxonomy` (oficios y técnicas de `infrastructure/seed-data.ts`) sobre una base **ya migrada**. Es la única vía prevista para cargarlo: no se insertan términos a mano en ninguna base (EPIC-04).

- **Idempotente:** inserta los términos que faltan y actualiza solo los que cambiaron en `seed-data.ts`. Repetirlo sin cambios informa `0 filas insertadas o actualizadas`.
- **No borra ni reactiva:** quitar un término de `seed-data.ts` no lo elimina de la base, y un término retirado (`deleted_at`) sigue retirado.
- **IDs fijos:** cada término conserva su ID de por vida. Para corregir un nombre se edita el texto, nunca el ID. Para añadir un término se usa un ID nuevo de `generateId()`.
- **Todo o nada:** valida todos los términos antes de escribir y lo escribe todo en una transacción.
- **Errores:** sin `DATABASE_URL`, o con un fallo de conexión o de credenciales, termina con código 1 y un mensaje con el código SQLSTATE, sin mostrar la URL.

Las pruebas de integración no dependen de la semilla: crean sus propios términos y los revierten o borran al terminar.
