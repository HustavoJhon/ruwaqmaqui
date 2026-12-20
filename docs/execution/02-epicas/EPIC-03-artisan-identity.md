# EPIC-03 · Artisan Identity

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** S
**Dependencias:** EPIC-02
**Objetivo de negocio:** el artesano es dueño de su identidad digital, no un proveedor dentro del catálogo de otro (`DOM §02`, principio 2). Esta épica crea esa identidad antes de que exista ninguna capacidad de venta.
**Trazabilidad:** `DOM §04(Artisan Identity)` `DOM §02` `BP §02`

## Features

### FEAT-03.1 · Perfil de artesano

#### US-03.1.1 · Crear Perfil de Artesano
Como usuario con email verificado, quiero crear mi Perfil de Artesano (nombre, biografía, oficio, ubicación), para tener una identidad pública en la plataforma antes de vender nada.

**Criterios de aceptación**
- Given una cuenta con email verificado, when completo el formulario de Perfil de Artesano, then el perfil se crea en estado no verificado (Nivel 0/1 según `GOV §03`).
- Given un Perfil creado, when otro usuario navega a su URL pública, then puede verlo aunque el artesano no tenga Tienda ni Productos todavía.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** EPIC-02
**Trazabilidad:** `DOM §04` `DOM §05(Fase 1)`

#### US-03.1.2 · Ver Perfil público de un Artesano
Como visitante, quiero ver el Perfil público de un artesano, para conocer quién está detrás de un producto antes de decidir algo.

**Criterios de aceptación**
- Given un Perfil de Artesano publicado, when un visitante sin cuenta lo visita, then puede ver biografía, oficio y ubicación sin necesidad de iniciar sesión.

**Complejidad:** S · **Prioridad:** Must · **Dependencias:** US-03.1.1
**Trazabilidad:** `BP §01` `BP §03`

## Checklist técnico (EPIC-03)

- [x] Modelo de `ArtisanProfile` separado de `Account` (Identity), con relación 1:1. Tabla `artisan_profiles` con `UNIQUE (account_id)` y borrado en cascada, módulo `modules/artisan-identity` ([sesión 040](../../development/sessions/2026-12-20-session-040.md))
- [x] URL pública de perfil accesible sin autenticación. `/artisans/:id` y `GET /api/artisan-profiles/profiles/:id`, solo para perfiles publicados (sesión 040)
- [ ] Campos de perfil validados con Zod compartido cliente/servidor. Desviación: reglas compartidas sin dependencias en `modules/artisan-identity/rules.ts` (límites y códigos de error), aplicadas por el dominio y por la web; sin Zod (sesión 040)

## Estado de implementación

Primer flujo en la [sesión 040](../../development/sessions/2026-12-20-session-040.md): crear borrador, editar, vista previa y solicitar publicación, con estados `draft`, `pending_verification` y `published`. Diferencia con US-03.1.1: el borrador se puede crear sin email verificado, porque la verificación todavía no existe (US-02.1.2). Lo que exige el email verificado es la publicación; sin él, el perfil queda pendiente y no es público. Ninguna historia se marca como hecha hasta que exista la verificación de email.

## Checklist QA (EPIC-03)

- [ ] Un visitante sin cuenta puede ver un Perfil de Artesano completo
- [ ] Un Perfil sin Tienda ni Productos se muestra correctamente, sin errores de UI por datos ausentes
