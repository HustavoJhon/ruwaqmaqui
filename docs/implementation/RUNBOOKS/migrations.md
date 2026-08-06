# Runbook · Migraciones

## Generar una migración

```bash
bun run db:generate
```

Genera un archivo SQL nuevo en el directorio de migraciones a partir del esquema actual de `packages/db/schema/`. Revisa el SQL generado manualmente antes de aplicarlo — nunca se aplica una migración sin haberla leído.

## Aplicar una migración

En desarrollo/prueba: `bun run db:push` (aplica el esquema directo, útil para iterar rápido).
En un entorno que ya tiene datos reales: aplicar la migración generada de forma explícita (no `db:push`, que puede ser destructivo sin previo aviso sobre datos existentes).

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
