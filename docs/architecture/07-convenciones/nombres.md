# Convenciones de Nombres

## Carpetas y paquetes de workspace

- `modules/<nombre-bounded-context>` — kebab-case, inglés, coincide con el nombre del dominio en `DOM §04` traducido literalmente (`craft-taxonomy` para "Craft Taxonomy & Heritage", `provenance-trust` para "Provenance & Trust").
- `packages/<nombre>` — kebab-case, inglés, nombre funcional corto (`core`, `db`, `events`).

## Dentro de un módulo (por capa)

| Capa | Convención | Ejemplo |
|---|---|---|
| `domain/` | Entidades y Value Objects en PascalCase, sin sufijo | `Product`, `Order`, `Money` |
| `application/` | Casos de uso con sufijo `UseCase` o verbo directo según se exponga | `PublishProductUseCase` |
| `infrastructure/` | Adaptadores con sufijo `Repository` (persistencia) o `Adapter` (servicio externo) | `DrizzleProductRepository`, `ResendEmailAdapter` |
| `presentation/` | Routers con sufijo `Router` | `catalogRouter` |

## Base de datos (Drizzle / PostgreSQL)

- Tablas: `snake_case`, plural, inglés — ya establecido en el esquema existente (`users`, `sessions`). Se mantiene esa convención para todas las tablas nuevas.
- Cada módulo prefija sus tablas con su propio dominio cuando exista riesgo de colisión de nombre genérico (`catalog_products`, no `products`, si "product" pudiera confundirse entre módulos — a evaluar caso por caso, sin sobre-prefijar tablas ya claras por contexto).
- Columnas de auditoría estándar en toda tabla de negocio: `created_at`, `updated_at`, `deleted_at` (nullable) — ya establecido en `ARQ §06`.
- IDs: columna `id`, tipo ULID/UUIDv7 (`docs/execution/EPIC-01`).

## Eventos y Commands

Ver `dto-command-query-event.md` — Events en español/PascalCase, Commands en inglés/camelCase.

## Ramas y commits

- Conventional Commits, ya decidido en `ARQ §12` (`feat:`, `fix:`, `chore:`, etc.)
- Ramas: `<tipo>/<módulo>-<descripción-corta>` (ej. `feat/catalog-publicar-producto`) — el módulo en el nombre de rama ayuda a anticipar conflictos de trabajo paralelo antes de abrir el PR.

## Variables de entorno

- `MAYUSCULA_CON_GUIONES_BAJOS`, prefijadas por módulo cuando son específicas de uno (`COMMERCE_PAYMENT_PROVIDER_KEY`) y sin prefijo cuando son transversales (`DATABASE_URL`, `PORT`).
- Todas validadas con un esquema Zod centralizado en `packages/config` al arranque (`docs/execution/EPIC-01`) — nunca leídas con `process.env.X` disperso por el código.
