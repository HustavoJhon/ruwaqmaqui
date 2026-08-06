# T16 · Definir la convención ULID/UUIDv7 para identificadores nuevos

## Objetivo
Documentar y dejar lista para aplicarse la convención de identificadores ULID/UUIDv7 para toda tabla nueva creada desde EPIC-02 en adelante, sin modificar retroactivamente los identificadores ya existentes de las 4 tablas de autenticación en esta tarea.

## Contexto
`ARQ §06` ya decidió ULID/UUIDv7 en lugar de enteros autoincrementales o texto arbitrario: "ordenables por tiempo, seguros para exponer en URLs públicas, amigables para sistemas distribuidos/sharding futuro". Las tablas actuales (`users`, `sessions`, `accounts`, `verifications`) usan `text` como tipo de columna `id`, generado por Better Auth con su propio esquema de identificadores — cambiar ese comportamiento no es alcance de EPIC-01 (tocaría el adaptador de autenticación de forma más profunda de lo que este epic cubre).

## Justificación
EPIC-02 en adelante empezará a crear tablas de dominio nuevas (`artisan_profiles`, `craft_terms`, etc.) — sin esta convención ya decidida y documentada de forma operativa (no solo en el documento de arquitectura, sino lista para usarse en código), cada equipo podría implementarla de forma distinta.

## Entradas
- Decisión ya tomada en `ARQ §06`.
- El paquete o utilidad elegida para generar ULID/UUIDv7 en el código (a determinar en el momento de implementación: librería ligera compatible con Bun).

## Salidas esperadas
- Una utilidad compartida en `packages/core` (`generateId()` o equivalente) que los módulos nuevos usarán para sus columnas `id`.
- Documentación operativa breve (puede vivir como comentario en el propio `packages/core` o en esta especificación) de cómo se usa.

## Dependencias
- T04 completada (existencia de `packages/core`).

## Archivos que probablemente serán creados o modificados
- `packages/core/src/id.ts` (o equivalente) con la función generadora
- `package.json` de `packages/core` (nueva dependencia si se usa una librería externa de generación ULID/UUIDv7)

## Riesgos específicos
- Aplicar esta convención retroactivamente a las tablas de auth existentes estaría fuera de alcance y generaría un riesgo real de romper el adaptador de Better Auth, que gestiona sus propios IDs — esta tarea debe limitarse explícitamente a dejar la convención lista para lo nuevo, no a migrar lo existente.

## Acceptance Criteria
- [ ] Given `packages/core`, when se importa su utilidad de generación de ID, then produce un ULID o UUIDv7 válido y ordenable por tiempo.
- [ ] Given dos IDs generados en momentos distintos, when se comparan como strings, then su orden lexicográfico coincide con su orden temporal de creación.
- [ ] Given las tablas de autenticación existentes, when se inspeccionan tras esta tarea, then no fueron modificadas.

## Definition of Done
- Utilidad de generación de ID disponible en `packages/core`, lista para ser usada por cualquier módulo de EPIC-02 en adelante.

## Estrategia de pruebas
Prueba unitaria simple sobre la función generadora: unicidad de valores generados y orden temporal correcto.

## Validación manual
Generar varios IDs en secuencia y confirmar manualmente que ordenan correctamente como strings.

## Rollback
Eliminar la utilidad de `packages/core` — no hay impacto en el resto del sistema, dado que ningún módulo de Fase 0-1 la consume todavía dentro del alcance de EPIC-01.

## Artefactos esperados
Utilidad de generación de ULID/UUIDv7 en `packages/core`, documentada y probada.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1, T16)
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.2)
- Arquitectura: `docs/architecture/07-convenciones/nombres.md` (columna `id`, tipo ULID/UUIDv7)
