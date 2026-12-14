# T16 · Definir la convención ULID/UUIDv7 para identificadores nuevos

## Resultado (2026-12-13)

AC verificados en la [sesión 022](../../development/sessions/2026-12-13-session-022.md). El formato elegido es UUIDv7 ([DEC-001](../../development/decisions/DEC-LOG.md)).

- [x] **(1) `generateId()` de `@ruwaqmaqui/core` produce un UUIDv7 válido y ordenable por tiempo.**
  - Sigue RFC 9562: versión 7 y variante `10`, en minúsculas.
  - 16 pruebas en `packages/core/src/id.test.ts` comprueban formato, instante codificado y unicidad, con 100 000 IDs reales y 10 000 en el mismo milisegundo.
  - Contra PostgreSQL 18.7, 600 IDs (300 reales y 300 en un mismo milisegundo) se convierten a `uuid` sin error, `uuid_extract_version` = 7, `uuid_extract_timestamp` coincide con el instante y el texto se conserva al volver de `uuid`.
- [x] **(2) El orden lexicográfico coincide con el temporal.**
  - Se comprueba con instantes simulados de 1970 a 8000, ordenando IDs barajados, con pausas reales y dentro del mismo milisegundo (contador monótono).
  - En PostgreSQL, ordenar por `uuid` da el mismo resultado que ordenar el texto con `COLLATE "C"`.
- [x] **(3) Las tablas de autenticación no se modificaron.**
  - No hay cambios en `packages/db`, `packages/auth` ni `drizzle.config.ts` (`git diff c5e7694 --` vacío).
  - En PostgreSQL 18.7 migrado, las 4 columnas `id` siguen siendo `text` sin valor por defecto.
  - Las suites de T12, T14a, T15, T14b y T17 pasan: db 62, auth 11, api 22, config 35.

Cómo se usa:
- `uuid("id").primaryKey().$defaultFn(generateId)` en Drizzle (ver `RUNBOOKS/database.md`).
- La documentación operativa está en el comentario de `packages/core/src/id.ts`.

Decisiones de implementación:
- Sin dependencias: solo Web Crypto, porque `packages/core` también puede llegar al navegador.
- Monótono dentro del proceso: contador de 12 bits y, si se agota, se avanza un milisegundo.
- Un retroceso del reloj de hasta 10 s se tolera manteniendo el orden. Uno mayor vuelve a la hora real, para no anclar los IDs en un instante erróneo.

Seis mutaciones del generador (sin contador, timestamp invertido, versión 4, sin variante, reinicio en el mismo milisegundo y sin límite de retroceso) hacen fallar las pruebas.

Commits: `bb501bf`, `cf74c27`.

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
