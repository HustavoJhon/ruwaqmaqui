# Estrategia de Migraciones

## Un esquema físico, propiedad lógica por módulo

PostgreSQL es una única base de datos física (`ARQ §06`, `ARQ §18` ADR-002), pero cada módulo es dueño exclusivo de sus propias tablas. La organización del código lo refleja: `packages/db/schema/<módulo>.ts`, un archivo de esquema por módulo, compuestos en una única instancia de Drizzle para la aplicación.

## Regla de propiedad

- Solo el equipo propietario de un módulo (`02-modulos/registro-modulos.md`) modifica el esquema de sus propias tablas.
- Ningún módulo hace `JOIN` directo contra las tablas de otro módulo a nivel de código de aplicación — si necesita datos de otro módulo, los obtiene por su contrato público (`04-contratos/`), nunca por acceso directo a su tabla.
- Un cambio de esquema que afecte a dos módulos (poco común, dado el punto anterior) requiere acuerdo explícito de ambos equipos propietarios antes de escribirse.

## Patrón expand/contract (ya decidido en `ARQ §14`)

Todo cambio de esquema que pueda romper compatibilidad con la versión de código actualmente desplegada sigue tres pasos, nunca uno solo:

1. **Expand**: añadir la nueva columna/tabla sin eliminar la anterior. El código viejo sigue funcionando.
2. **Migrar código**: desplegar el código que usa la nueva estructura, coexistiendo temporalmente con la vieja.
3. **Contract**: una vez todo el tráfico usa la nueva estructura, eliminar la columna/tabla vieja en una migración separada.

Nunca se combina una migración destructiva con el mismo despliegue que la necesita — el rollback de una migración nunca es "revertir el `DROP`", es "no haber llegado a Contract todavía".

## Rollback

Las migraciones de Drizzle son forward-only por convención de este proyecto. El rollback de un despliegue problemático es **volver a desplegar la imagen de código anterior**, nunca revertir la migración — por eso el patrón expand/contract es obligatorio, no opcional, para cualquier cambio que un rollback de código pudiera necesitar sobrevivir.

## Nomenclatura de archivos de migración

Generadas por `drizzle-kit generate` con su convención automática — no se renombran manualmente. El mensaje de commit que acompaña una migración siempre referencia el módulo afectado (`feat/catalog: agrega columna craft_term_id a products`).

## Datos semilla (`seed`)

Cada módulo que requiera datos iniciales (el caso más claro: `craft-taxonomy`, `docs/execution/EPIC-04`) mantiene su propio script de seed en `scripts/seed/<módulo>.ts`, versionado y reproducible — nunca cargado manualmente en un entorno sin dejar rastro de cómo se generó.
