# Decision Log

Decisiones locales de implementación, con el formato de [`DECISION_LOG_TEMPLATE.md`](../DECISION_LOG_TEMPLATE.md). Es un registro append-only: las entradas no se renumeran ni se borran; las superadas se marcan como «Superada por DEC-YYY».

## DEC-001 · UUIDv7 propio sobre Web Crypto para `generateId()`

**Fecha:** 13/12/2026
**Agente/Autor:** Claude
**Tarea o épica relacionada:** T16 / EPIC-01

### Contexto

`ARQ §06` y `docs/architecture/07-convenciones/nombres.md` fijan «ULID/UUIDv7» para las columnas `id` de las tablas nuevas. T16 deja abiertas dos cosas: cuál de los dos formatos usar y qué «librería ligera compatible con Bun» lo genera.

### Decisión

`generateId()` de `packages/core` genera **UUIDv7** (RFC 9562) en minúsculas, con una implementación propia de unas 40 líneas basada en `crypto.getRandomValues`, sin dependencias. En PostgreSQL se guarda en el tipo nativo `uuid`.

### Alternativas consideradas

- **ULID** (26 caracteres Crockford base32): PostgreSQL no tiene un tipo nativo para ULID; habría que guardarlo como `text` (26 bytes más overhead, en lugar de 16) o convertirlo. UUIDv7 ofrece el mismo orden temporal con un formato estándar.
- **`Bun.randomUUIDv7()`**: sin dependencias, pero solo existe en Bun. `packages/core` es el núcleo compartido (Money, Slug…) y también puede importarse desde `apps/web`, que se ejecuta en el navegador.
- **Paquete npm (`uuid` v10+, `uuidv7`)**: añadiría una dependencia para unas 40 líneas de código bien especificadas. Se puede adoptar más adelante sin cambiar el formato.
- **`uuidv7()` de PostgreSQL 18 como valor por defecto de columna**: es compatible (se verificó en PG 18.7), pero el ID solo existiría tras el `INSERT`. Generarlo en la aplicación permite conocerlo antes: en eventos, idempotencia o respuestas.

### Justificación

- Formato estándar: tipo nativo `uuid` (16 bytes) y funciones de PostgreSQL 18 (`uuid_extract_version`, `uuid_extract_timestamp`).
- Mismo orden en texto y en `uuid`.
- Portable a cualquier entorno con Web Crypto.
- Monótono dentro del proceso: contador de 12 bits (RFC 9562 §6.2, método 1) y tolerancia acotada (10 s) a los retrocesos del reloj.

### Impacto

- Solo `packages/core` (`src/id.ts`). Ningún módulo lo usa todavía.
- Las tablas de autenticación (`id text`, generados por Better Auth) no cambian.
- Reversible sin coste mientras no haya tablas que lo usen. Después, cambiar de implementación es posible siempre que se conserve el formato UUIDv7.

### Documentos afectados

- `docs/execution/09-task-specifications/T16-convencion-ulid.md` (resultado).
- `docs/implementation/RUNBOOKS/database.md` (uso en esquemas nuevos).

### Estado

Aceptada.

### Revisión futura

- Si un módulo necesita IDs no ligados a la fecha de creación, por ejemplo para no revelar cuándo se creó un recurso público, se decide en ese módulo.
- Si las 4 tablas de autenticación se migran a UUIDv7, deberá decidirse aparte, como indica el plan de EPIC-01 (§1, T16).
