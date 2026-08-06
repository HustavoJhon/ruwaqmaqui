# Runbook · Rollback

## Regla fundamental

El rollback de un despliegue problemático es **volver a desplegar la imagen de código anterior** — nunca revertir una migración de base de datos (`docs/architecture/09-migraciones/estrategia-migraciones.md`). Por eso el patrón expand/contract (`RUNBOOKS/migrations.md`) es obligatorio: el código anterior debe seguir funcionando correctamente contra el esquema ya migrado.

## Pasos

1. **Identificar la última versión buena** — la imagen/commit desplegado exitosamente antes del cambio problemático.
2. **Redesplegar esa imagen** sobre el entorno afectado (staging o producción).
3. **Verificar `/health`** inmediatamente tras el redespliegue.
4. **No tocar el esquema de base de datos** como parte de este proceso — si el esquema ya avanzó (fase Expand), el código anterior debe tolerarlo sin cambios.
5. **Documentar el incidente** — qué falló, cuándo se detectó, qué versión se restauró. (Si el proyecto ya tiene `docs/development/IMPLEMENTATION_SESSION_TEMPLATE.md` en uso, un rollback también se documenta ahí, marcando el resultado como corrección de una sesión previa, no como una sesión nueva de features.)

## Cuándo NO se puede hacer rollback simple

Si el problema ya llegó a la fase **Contract** de una migración (la columna/tabla vieja ya fue eliminada), el rollback de código por sí solo no basta — el código anterior fallaría contra el esquema nuevo. En ese caso:
- No se revierte el esquema.
- Se corrige hacia adelante (forward-fix) con un despliegue nuevo, nunca revirtiendo una migración ya en fase Contract.
- Es la razón exacta por la que el patrón expand/contract exige un período de convivencia — nunca ir directo a Contract sin haber verificado que Expand + código nuevo funcionan de forma estable primero.

## Checklist post-rollback

- [ ] `/health` responde `200`.
- [ ] El flujo crítico afectado (ej. checkout, si el incidente fue en `commerce`) se verificó manualmente, no solo el health check genérico.
- [ ] El incidente está documentado con causa raíz, no solo con "se revirtió".
- [ ] Si la causa raíz fue una migración mal secuenciada, se registra como aprendizaje explícito antes de la próxima migración de ese módulo.

## Referencias
- `docs/architecture/09-migraciones/estrategia-migraciones.md`
- `RUNBOOKS/migrations.md`, `RUNBOOKS/deploy-staging.md`, `RUNBOOKS/troubleshooting.md`
