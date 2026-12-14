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

> **Limitación conocida de `drizzle-kit` 0.31.10:** si la conexión o una sentencia fallan (puerto cerrado, contraseña incorrecta, base inexistente, SQL inválido), el comando termina con código 1 **sin imprimir el error**: solo se ve `applying migrations...`. Comprueba el código de salida y, para ver la causa, conecta con `psql "$DATABASE_URL"`. Una URL mal formada sí muestra el error, incluida la URL completa, así que no copies esa salida si contiene una contraseña.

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

Por `turbo run test` se omiten siempre: el modo estricto de variables de Turborepo no pasa `TEST_DATABASE_URL`. Exponerla en CI corresponde a T20.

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
