# Contrato · modules/artisan-identity

**Tipo:** Bounded Context
**Fase:** 0 · **Equipo propietario:** Core Platform
**Responsabilidad:** perfil público del artesano — oficio, biografía, ubicación. La identidad digital que el artesano posee, no un dato de cuenta.

## Depende de (permitido)
- `identity` (query síncrona: validar cuenta existente)
- `craft-taxonomy` (query síncrona: oficio/técnica válidos)
- `packages/db`, `packages/core`, `packages/events`, `packages/validation`

## Nunca depende de
- `catalog`, `commerce` ni ningún módulo de comercio — un Perfil de Artesano es válido y completo sin ninguna Tienda ni Producto (`DOM §10`)

## Contrato público (`index.ts`)

**Commands**
- `createArtisanProfile(accountId, input) → ArtisanProfileId`
- `updateArtisanProfile(profileId, input) → void`

**Queries**
- `getArtisanProfile(profileId) → ArtisanProfileView | null`
- `getArtisanProfileByAccount(accountId) → ArtisanProfileView | null`

**Tipos/DTOs expuestos**
- `ArtisanProfileView` (id, accountId, nombre, biografía, oficioId, técnicaId, ubicación, nivelVerificación — este último leído de `provenance-trust`, no almacenado aquí)

## Eventos que publica
| Evento | Cuándo | Payload conceptual |
|---|---|---|
| `PerfilDeArtesanoCreado` | Al crear el perfil | profileId, accountId, oficioId |
| `PerfilActualizado` | Al editar datos del perfil | profileId, campos modificados |

## Eventos que consume
| Evento | De qué módulo | Reacción |
|---|---|---|
| `EmailVerificado` | `identity` | Habilita mostrar el llamado a crear Perfil de Artesano |
| `ArtesanoVerificado` | `provenance-trust` | Actualiza la insignia visible en `ArtisanProfileView` |

## API pública esperada
- **Estilo:** RPC interno + REST público de solo lectura (perfil es contenido indexable por `apps/site`)
- **Consumidores esperados:** `apps/web` (edición), `apps/site` (lectura pública, SEO)
- **Operaciones de alto nivel:** crear/editar perfil, consultar perfil por ID o por cuenta

## Notas de versionado
`ArtisanProfileView` es de lectura pública indexada por `apps/site` (SEO) — cambios de forma deben coordinarse con Localization/SEO al llegar Fase 2.
