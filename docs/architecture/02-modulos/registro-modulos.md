# Registro de Módulos

> **Alineación 2026-11-15.** `organizations` se adelanta de la Fase 2 a la **Fase 1 estratégica** ([ADR-0002](../decisions/ADR-0002-modelo-vendedor.md)), y la columna "Fase" de esta tabla sigue la numeración anterior. Correspondencia completa con las fases vigentes: [`docs/product/roadmap.md`](../../product/roadmap.md). Cómo afectan las decisiones de producto a cada módulo: [`mapa-decisiones-producto.md`](mapa-decisiones-producto.md).

Ownership por equipo funcional, no por persona individual (el roster real del equipo no está definido en ningún documento estratégico — asignar nombres propios aquí sería inventar información). Cuando exista un equipo real, cada "Equipo" de esta tabla se mapea a las personas correspondientes sin cambiar esta arquitectura.

| Módulo | Tipo | Fase | Equipo propietario | Capas completas | Contrato |
|---|---|---|---|---|---|
| `identity` | Bounded Context | 0 | Equipo Core Platform | domain/application/infrastructure/presentation | `04-contratos/identity.md` |
| `artisan-identity` | Bounded Context | 0 | Equipo Core Platform | domain/application/infrastructure/presentation | `04-contratos/artisan-identity.md` |
| `craft-taxonomy` | Bounded Context (Open Host Service) | 0 | Equipo Core Platform | domain/application/infrastructure/presentation | `04-contratos/craft-taxonomy.md` |
| `provenance-trust` | Bounded Context | 0 | Equipo Confianza | domain/application/infrastructure/presentation | `04-contratos/provenance-trust.md` |
| `permissions-audit` | Bounded Context (Open Host Service, cross-cutting) | 0 | Equipo Core Platform | domain/application/infrastructure/presentation | `04-contratos/permissions-audit.md` |
| `content-authoring` | Bounded Context | 1 | Equipo Contenido | domain/application/infrastructure/presentation | `04-contratos/content-authoring.md` |
| `catalog` | Bounded Context | 1 | Equipo Comercio | domain/application/infrastructure/presentation | `04-contratos/catalog.md` |
| `commerce` | Bounded Context | 1 | Equipo Comercio | domain/application/infrastructure/presentation | `04-contratos/commerce.md` |
| `reputation-reviews` | Bounded Context (Conformist de Commerce) | 1 | Equipo Comercio | domain/application/infrastructure/presentation | `04-contratos/reputation-reviews.md` |
| `notifications` | Bounded Context (consumidor puro) | 1 | Equipo Contenido | application/infrastructure/presentation | `04-contratos/notifications.md` |
| `trust-safety` | Bounded Context | 1 | Equipo Confianza | domain/application/infrastructure/presentation | `04-contratos/trust-safety.md` |
| `moderation` | Bounded Context | 1 | Equipo Confianza | domain/application/infrastructure/presentation | `04-contratos/moderation.md` |
| `administration` | Bounded Context (compone lecturas, sin dominio propio) | 1 | Equipo Confianza | application/presentation | `04-contratos/administration.md` |
| `search-discovery` | Bounded Context (proyección de solo lectura) | 2 | — (pendiente de asignar en su fase) | — | `04-contratos/fase2-6-stubs.md` |
| `localization-seo` | Bounded Context | 2 | — | — | `04-contratos/fase2-6-stubs.md` |
| `organizations` | Bounded Context | 2 | — | — | `04-contratos/fase2-6-stubs.md` |
| `social-engagement` | Bounded Context | 3 | — | — | `04-contratos/fase2-6-stubs.md` |
| `messaging` | Bounded Context | 3 | — | — | `04-contratos/fase2-6-stubs.md` |
| `learning` | Bounded Context | 4 | — | — | `04-contratos/fase2-6-stubs.md` |
| `donations` | Bounded Context | 4 | — | — | `04-contratos/fase2-6-stubs.md` |
| `events-tourism` | Bounded Context | 5 | — | — | `04-contratos/fase2-6-stubs.md` |
| `analytics-insights` | Bounded Context (consumidor puro) | 2+ | — | — | `04-contratos/fase2-6-stubs.md` |

## Packages (shared kernel)

| Package | Responsabilidad | Puede depender de |
|---|---|---|
| `core` | Value objects genéricos (Money, Slug, MediaRef, Result) | nada (base de la pirámide) |
| `db` | Cliente Drizzle, schema compuesto, migraciones | `core` |
| `auth` | Puerto de autenticación + adaptador Better Auth | `core`, `db` |
| `events` | Contratos de eventos + bus in-process | `core` |
| `validation` | Esquemas Zod compartidos | `core` |
| `api-client` | Cliente tipado Hono RPC | `core` |
| `ui` | Design system (Tailwind + shadcn) | `core` |
| `i18n` | Mensajes y utilidades de localización | `core` |
| `config` | Env schema, tsconfig/oxlint base | nada |

## Regla de ownership

Solo el equipo propietario de un módulo modifica sus capas `domain/`, `application/` e `infrastructure/`. Cualquier otro equipo que necesite un cambio de comportamiento lo solicita al equipo propietario — nunca lo implementa directamente dentro del módulo ajeno. El único código que un equipo externo puede tocar en un módulo ajeno es su propio consumo del `index.ts` público.
