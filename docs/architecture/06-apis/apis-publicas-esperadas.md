# APIs Públicas Esperadas

Decisión ya tomada en `ARQ §07`: RPC tipado (`hono/client`) para consumidores de primera parte, REST+OpenAPI (`@hono/zod-openapi`) solo donde haya consumidores externos reales. Este documento aplica esa decisión módulo por módulo.

| Módulo | Consumidores esperados | Estilo | Operaciones de alto nivel expuestas |
|---|---|---|---|
| `identity` | `apps/web`, `apps/site`, `apps/mobile` (Fase 6) | RPC interno + Better Auth handler nativo | Registro, verificación, sesión |
| `artisan-identity` | `apps/web` (escritura), `apps/site` (lectura pública) | RPC interno + lectura SSR | Crear/editar/consultar perfil |
| `craft-taxonomy` | `artisan-identity`, `catalog`, `content-authoring` (internos); `apps/web` (formularios) | RPC interno | Listar oficios/técnicas |
| `provenance-trust` | `apps/web` | RPC interno | Solicitar/revisar verificación |
| `permissions-audit` | Solo otros módulos de backend | RPC interno, nunca expuesto a `apps/*` directamente | Autorizar, auditar |
| `content-authoring` | `apps/web` (escritura), `apps/site` (lectura pública SEO) | RPC interno + lectura SSR | Publicar/editar Historia y Proceso |
| `catalog` | `apps/web`, `apps/site` (lectura pública) | RPC interno + lectura SSR | Tienda, Producto, Colección |
| `commerce` | `apps/web` | RPC interno | Carrito, checkout, ciclo de vida del Pedido |
| `reputation-reviews` | `apps/web` (escritura), `apps/site`/`catalog` (lectura agregada) | RPC interno + lectura embebida | Publicar reseña, consultar puntuación |
| `notifications` | Ninguno externo — puramente reactivo | — | — |
| `trust-safety` | `apps/web` (abrir disputa), `administration` | RPC interno | Disputas, señales de fraude |
| `moderation` | `apps/web` (reportar), `administration` | RPC interno | Reportar, resolver |
| `administration` | `apps/web` (panel interno) | RPC interno, acceso restringido | Dashboard operativo agregado |

## Cuándo pasar de RPC interno a REST+OpenAPI

Ningún módulo de Fase 0-1 necesita REST+OpenAPI todavía — no hay consumidores externos hasta `Public API/Integrations` (Fase 6, `ARQ §07`, `BP §05`). Cuando ese módulo se aborde, expondrá una capa de traducción sobre los módulos existentes (probablemente `catalog`, `content-authoring`, `artisan-identity` primero) sin que esos módulos cambien su contrato RPC interno — la capa pública es un adaptador adicional, no un reemplazo.
