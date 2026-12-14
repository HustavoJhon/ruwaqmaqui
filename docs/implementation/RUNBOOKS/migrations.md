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

`db:migrate` ejecuta `drizzle-kit migrate`: aplica en orden las migraciones de `packages/db/migrations/` que aún no figuran en la tabla `__drizzle_migrations` de la base de datos. La URL solo sale de `DATABASE_URL`, sin valor por defecto. Si falta, el comando termina con error (`Either connection "url" or "host", "database" are required`). Necesita el driver `postgres` (D4), que se instala en T14a; hasta entonces termina con error pidiendo un driver.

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
