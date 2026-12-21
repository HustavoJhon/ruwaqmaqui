# Progress Tracker

Estado real del proyecto. Este documento se actualiza con cada sesión de trabajo (ver `WORKFLOW.md`, OpenCode lo actualiza tras cada push exitoso) — nunca se reescribe de golpe. Las filas no se eliminan al cerrarse; el historial de cierre queda como registro permanente al final del documento, mismo espíritu de auditoría append-only que ya rige el resto del proyecto (`docs/architecture/04-contratos/permissions-audit.md`).

**Última actualización:** 2026-12-20 · **Catálogo de productos (EPIC-08)** ([sesión 041](sessions/2026-12-20-session-041.md)): módulo `catalog` con borrador, publicado y archivado, fotos (tipo verificado por contenido, disco local), precio en unidades menores con la moneda base del artesano y disponibilidad en stock o bajo pedido. El artesano administra solo sus piezas en `/profile/products` y solo publica con su perfil publicado; los visitantes recorren `/products` con búsqueda y filtros en la URL y abren `/products/:id`, con la autoría enlazada. 582 pruebas, 0 fallos; E2E 38/38 en Chromium (escritorio y móvil). Antes (2026-12-20): **Perfil de artesano (EPIC-03)** ([sesión 040](sessions/2026-12-20-session-040.md)): módulo `artisan-identity` con estados borrador, pendiente de verificación y publicado. Desde `/profile` se crea, edita, previsualiza y envía el perfil; `/artisans` muestra los publicados. Solo se publica con el email verificado y cada cuenta administra únicamente su perfil. Además, materiales y regiones en la taxonomía y filtros del directorio por oficio y región. 472 pruebas, 0 fallos; E2E 26/26 y 7/7 en Chromium headless. Antes (2026-12-20): **CORS restringido por entorno (US-02.2.1)** ([sesión 039](sessions/2026-12-20-session-039.md)): lista explícita `CORS_ALLOWED_ORIGINS` sin comodines, la misma para Better Auth, y 403 a orígenes desconocidos; 353 pruebas, 0 fallos. La privacidad del registro queda pendiente de decisión: Better Auth solo oculta los duplicados con `autoSignIn: false` o con verificación de email. Antes (2026-12-17): **Cuentas en la web** ([sesión 038](sessions/2026-12-17-session-038.md)): `/register`, `/login`, `/account` y cierre de sesión conectados a Better Auth (antes eran maquetas); corregido el 403 `INVALID_ORIGIN` que impedía autenticarse con `bun run dev`; E2E 15/15 en Chromium headless; 304 pruebas, 0 fallos. Pendientes: correo, verificación de email y CORS. Antes: **EPIC-04 iniciada: taxonomía de oficios y técnicas** ([sesión 037](sessions/2026-12-17-session-037.md)): tablas `craft_terms` / `technique_terms`, módulo `craft-taxonomy` con semilla idempotente (`bun run db:seed`, 9 oficios y 25 técnicas, lista provisional), API `GET /api/craft-taxonomy/*` y páginas `/crafts` en la web; 283 pruebas, 0 fallos. US-04.1.1 implementada pero no cerrada hasta validar la lista con artesanos. Antes: **Previews de Vercel desactivadas** ([sesión 036](sessions/2026-12-17-session-036.md)): `vercel.json` con `ignoreCommand` omite los builds que no son de producción; el check `Vercel` de la PR #1 pasa (`Canceled by Ignored Build Step`). Production no cambia y sigue pendiente de decisión. Antes: **Diagnóstico de Vercel** ([sesión 035](sessions/2026-12-17-session-035.md), sin cambios): las previews y el último Production (`78b3402`) fallan con `STATIC_BUILD_NO_OUT_DIR` porque Vercel espera `dist/` y la web está en `apps/web/dist/client`. `ruwaqmaqui.vercel.app` sirve `8c55538` (anterior al monorepo) y da 404 en `/`. Falta que el product owner decida qué hacer con Vercel, junto con el hosting de la API. Antes: **D7.1–D7.8 de T11 aprobadas y registradas** ([sesión 034](sessions/2026-12-17-session-034.md)): Neon, `aws-sa-east-1` provisional y solo staging. T11 sigue sin provisionar y T25 sigue bloqueada. Además, `bootstrap-project.md` y `troubleshooting.md` corregidos y validados en un clon limpio. Antes (2026-12-16): preparación de T25 ([sesión 033](sessions/2026-12-16-session-033.md)): `Dockerfile` y `docker-compose.yml` corregidos y validados en un entorno desechable. Antes (2026-12-14): **T24 aprobada** ([sesión 031](sessions/2026-12-14-session-031.md)): con PostgreSQL detenido, la API (mismo PID 213131) respondió `/health` 503 y 500 controlados en las operaciones de autenticación; al restaurarlo, 200 y sesión, inicio de sesión y registro sin reiniciar. Se corrigieron dos defectos: SQL con token de sesión y email en los logs de Better Auth, y peticiones cortadas por Bun con una base sin respuesta (`connect_timeout` 3 s). Gate automatizado y reproducible con proxy TCP; 218 pruebas, 0 omitidas; CI `49405446810`. Antes: **T23 aprobada** ([sesión 030](sessions/2026-12-14-session-030.md)): `GET /health` sin autenticación con `select 1` real; 200 con la base, 503 con la base caída (en ms) y vuelta a 200 sin reiniciar la API; respuesta sin datos internos; 206 pruebas con PostgreSQL 18.7, 0 omitidas. Antes (2026-12-13): **T22 aprobada** ([sesión 029](sessions/2026-12-13-session-029.md)): logger JSON propio en `apps/api` con redacción de secretos, arranque y errores fatales y HTTP registrados, 500 genérico, sin `console` ni supresiones; 193 pruebas con PostgreSQL 18.7, 0 omitidas. Antes: **T19 y T21 aprobadas** ([sesión 028](sessions/2026-12-13-session-028.md)): `lint` por paquete con `--affected` (PR #4, `49208199371`: los cuatro jobs solo procesan `@ruwaqmaqui/core`); intento de fusión de la PR rota #5 rechazado por GitHub (HTTP 405, `Required status check "test" is failing.`) con protección temporal en `dev`, ya retirada. Antes: gate T21 con PRs de prueba contra `dev` y protección temporal (ya retirada): PR #2 válida en verde con `--affected` limitado a `@ruwaqmaqui/core`; PR #3 con test roto: `test` en rojo y PR `BLOCKED`. **T21 2/3** (falta un intento real de fusión) y **T19 1/2** (AC2 cumplido salvo `lint`, que recorre todo el repositorio) ([sesión 027](sessions/2026-12-13-session-027.md)). Antes: primera ejecución real de CI (GitHub Actions `49205117500`, PR #1 en borrador, `91d54b3`): **T20 aprobada** 3/3 AC (PostgreSQL 18.7 `healthy`, `db:migrate` antes de las pruebas, 168 pass / 0 fail / 0 skip); **T19** con AC1 demostrado y AC2 (`--affected` con un solo paquete) pendiente ([sesión 026](sessions/2026-12-13-session-026.md)). Antes, T19 implementada, **pendiente de ejecución real** en GitHub Actions: `.github/workflows/ci.yml` con lint, typecheck, build y test (PostgreSQL 18.7 de servicio) con `--affected`, simulado en local ([sesión 025](sessions/2026-12-13-session-025.md)). Antes, T20 preparada pero **pendiente de T19** (sin workflow ni ejecución real): en CI `TEST_DATABASE_URL` es obligatoria y Turbo la transmite; ensayo equivalente a CI sobre PostgreSQL 18.7 con 168 pruebas, 0 omitidas ([sesión 024](sessions/2026-12-13-session-024.md)). Antes, T18 cerrada (gate del Bloque 2): `db:generate`, `db:migrate` (×2), `db:studio` y `db:push` (desechable) verificados contra PostgreSQL 18.7; `db:migrate` ya informa de los errores de conexión, credenciales y SQL sin filtrar credenciales ([sesión 023](sessions/2026-12-13-session-023.md)). Antes, T16 cerrada: `generateId()` UUIDv7 en `packages/core`, ordenable por tiempo y verificado contra el tipo `uuid` de PostgreSQL 18.7; tablas de auth intactas ([sesión 022](sessions/2026-12-13-session-022.md), [DEC-001](decisions/DEC-LOG.md)). Antes, T17 cerrada: variables de entorno validadas con un esquema Zod central en `packages/config`; `apps/api` no arranca con configuración inválida y Better Auth recibe `secret` y `baseURL` validados; `.env.example` versionado ([sesión 021](sessions/2026-12-13-session-021.md)). Antes, T14b cerrada: registro, login, sesión y logout verificados por HTTP sobre PostgreSQL, con persistencia tras reiniciar la API ([sesión 020](sessions/2026-12-13-session-020.md)). Antes, T15 cerrada: **PostgreSQL es el runtime activo y SQLite deja de serlo** ([sesión 019](sessions/2026-12-13-session-019.md)). Antes, T14a cerrada: migración aplicada y verificada en PostgreSQL 18.7 desechable ([sesión 018](sessions/2026-12-13-session-018.md)). Antes, T13 cerrada: migración inicial de PostgreSQL en `packages/db/migrations/`, script `db:migrate` y `drizzle/` retirada ([sesión 017](sessions/2026-12-13-session-017.md)). Antes, 2026-12-05: D1–D8 del bloque PostgreSQL aprobadas ([ADR-0006](../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución) y T12 cerrada ([sesión 016](sessions/2026-12-05-session-016.md)). Estado verificado contra el código y el historial de Git, no inferido.

## Leyenda de estado

`⬜ No iniciada` · `🟨 En progreso` · `✅ Cerrada` · `🟥 Bloqueada` · `⏸️ Aplazada`

---

## Estado por Fase estratégica (vigente — [ADR-0005](../architecture/decisions/ADR-0005-secuencia-estrategica-roadmap.md))

Correspondencia épica → fase: [`docs/product/roadmap.md`](../product/roadmap.md).

| Fase | Objetivo | Épicas | Estado | Fecha inicio | Gate cumplido |
|---|---|---|---|---|---|
| 0 — Fundación técnica y validación | Monorepo, PostgreSQL, CI, observabilidad | EPIC-01 | 🟨 | 05/08/2026 | ⬜ |
| 1 — Identidad, artesanos, asociaciones y confianza | Cuentas, perfiles, colectivos, verificación | EPIC-02, 03, 04, 05, 06, 17 | ⬜ | — | ⬜ |
| 2 — Historias, contenido y catálogo | La historia precede al producto | EPIC-07, 08, 13 | ⬜ | — | ⬜ |
| 3 — Personalización, inventario y producción | Variantes, bajo pedido, capacidad | EPIC-28, 29 | ⬜ | — | ⬜ |
| 4 — Ecommerce, checkout, pagos y pedidos | Primera compra real de punta a punta | EPIC-09, 10, 11, 12, 14 | ⬜ | — | ⬜ |
| 5 — Internacionalización, envío y expansión | Idiomas, envío y multimoneda en producción | EPIC-16, 30, 31 | ⬜ | — | ⬜ |
| 6 — Crecimiento, analítica y móvil | Descubrimiento, comunidad, analítica, apps | EPIC-15, 18, 19, 20, 25, 26, 27, 32 | ⬜ | — | ⬜ |
| Sin fase asignada | Conservadas, no descartadas | EPIC-21, 22, 23, 24 | ⬜ | — | — |

## Estado por Fase (roadmap unificado — `BP §07`) · *referencia histórica, sustituida por la tabla anterior*

| Fase | Objetivo | Estado | % avance | Fecha inicio | Fecha cierre | Gate cumplido |
|---|---|---|---|---|---|---|
| 0 — Fundación | Sentar identidad de confianza | 🟨 | __ % | __/__/____ | __/__/____ | ⬜ |
| 1 — MVP comercial y narrativo | Validar narrativa + verificación → compra real | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 2 — Descubrimiento y Organizaciones | Hacer encontrable lo publicado | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 3 — Comunidad | Activar lazos sociales | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 4 — Educación, donaciones y confianza ampliada | Extender la relación económica | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 5 — Presencia física | Conectar identidad digital con experiencias reales | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |
| 6 — Móvil y escala técnica | Extender alcance, preparar infraestructura de escala | ⬜ | __ % | __/__/____ | __/__/____ | ⬜ |

## Estado por Épica — Fase 0 y Fase 1 (descompuestas en historias y tareas)

> La columna "Fase" usa la numeración `BP §07` de los archivos de épica. Para la fase estratégica vigente, ver la primera tabla.

| Épica | Fase | Estado | % avance | Fecha inicio | Fecha cierre | Historias hechas | Plan de implementación |
|---|---|---|---|---|---|---|---|
| EPIC-01 Infraestructura técnica base | 0 | 🟨 | 90 % (28/31 tareas, T07a, T10a, T10b y T10c incluidas; T14 dividida en T14a/T14b) | 05/08/2026 | __/__/____ | 0 / 6 | `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` |
| EPIC-02 Identity & Access | 0 | 🟨 | flujo de cuenta en la web y CORS; faltan correo, verificación y privacidad del registro | 17/12/2026 | __/__/____ | 0 / 3 | _(sin plan; [sesión 038](sessions/2026-12-17-session-038.md))_ |
| EPIC-03 Artisan Identity | 0 | 🟨 | checklist técnico 2/3 (sin Zod: reglas compartidas propias); QA 0/2. Publicación real bloqueada por la verificación de email | 20/12/2026 | __/__/____ | 0 / 2 (US-03.1.1 y US-03.1.2 implementadas, pendientes de la verificación de email) | _(sin plan; [sesión 040](sessions/2026-12-20-session-040.md))_ |
| EPIC-04 Craft Taxonomy mínima | 0 | 🟨 | checklist técnico 2/2 (materiales y regiones incluidos); QA 1/2 | 17/12/2026 | __/__/____ | 0 / 2 (US-04.1.1 implementada, lista provisional) | _(sin plan; [sesiones 037](sessions/2026-12-17-session-037.md) y [040](sessions/2026-12-20-session-040.md))_ |
| EPIC-05 Provenance & Trust — Niveles 1-2 | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 4 | _(pendiente)_ |
| EPIC-06 Permissions & Audit básico | 0 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-07 Content Authoring | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 5 | _(pendiente)_ |
| EPIC-08 Catalog | 1 | 🟨 | checklists sin marcar (redactados para Tienda y Nivel 2); regla provisional: perfil publicado | 20/12/2026 | __/__/____ | 0 / 4 (US-08.2.1 y US-08.2.2 implementadas sin Tienda ni Nivel 2) | _(sin plan; [sesión 041](sessions/2026-12-20-session-041.md))_ |
| EPIC-09 Commerce básico | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 6 | _(pendiente)_ |
| EPIC-10 Reputation & Reviews | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-11 Notifications | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 3 | _(pendiente)_ |
| EPIC-12 Trust & Safety mínimo | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 3 | _(pendiente)_ |
| EPIC-13 Moderación básica | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 2 | _(pendiente)_ |
| EPIC-14 Administration mínima | 1 | ⬜ | __ % | __/__/____ | __/__/____ | __ / 1 | _(pendiente)_ |

## Estado por Épica — Fase 2 a 6 (backlog de alto nivel, no descompuestas todavía)

| Épica | Fase | Estado |
|---|---|---|
| EPIC-15 Search & Discovery | 2 | ⬜ |
| EPIC-16 Localization inicial | 2 → **5 estratégica** (ADR-0004) | ⬜ |
| EPIC-17 Organizations & Governance | 2 → **1 estratégica** (ADR-0002) | ⬜ (sin descomponer) |
| EPIC-18 Social & Engagement | 3 | ⬜ |
| EPIC-19 Publicaciones efímeras | 3 | ⬜ |
| EPIC-20 Messaging | 3 | ⬜ |
| EPIC-21 Learning | 4 | ⬜ |
| EPIC-22 Donations | 4 | ⬜ |
| EPIC-23 Consejo Asesor Cultural + Certificación Nivel 3 | 4 | ⬜ |
| EPIC-24 Events & Tourism | 5 | ⬜ |
| EPIC-25 Aplicación móvil | 6 | ⬜ |
| EPIC-26 Extracción selectiva de servicios | 6 | ⬜ |
| EPIC-27 API pública | 6 | ⬜ |
| EPIC-28 Variantes y personalización *(nueva, ADR-0003)* | 3 estratégica | ⬜ |
| EPIC-29 Producción bajo pedido, capacidad y plazos *(nueva, ADR-0003)* | 3 estratégica | ⬜ |
| EPIC-30 Envío internacional *(nueva, ADR-0004)* | 5 estratégica | ⬜ |
| EPIC-31 Multimoneda y pagos internacionales *(nueva, ADR-0004)* | 5 estratégica | ⬜ |
| EPIC-32 Analytics & Insights *(nueva, ADR-0005)* | 6 estratégica | ⬜ |

Estas filas permanecen en `⬜ No iniciada` hasta que su fase alcance el gate correspondiente y la épica se descomponga en historias (`docs/execution/00-metodologia.md`, planificación por olas) — en ese momento se les añade una tabla de tareas propia, siguiendo el mismo formato que EPIC-01 abajo.

## Detalle de tareas — EPIC-01 (única épica descompuesta a nivel de Task Specification hasta ahora)

| Tarea | Estado | Fecha | Sesión de implementación |
|---|---|---|---|
| T01 Confirmar línea base | ✅ ¹ | 05/08/2026 | Sin registro: anterior al logging de sesiones (ver nota ¹) |
| T02 Instalar Turborepo | ✅ | 05/08/2026 | Sin registro de sesión. Evidencia: commits `38c8e46`, `60a390d`, `turbo.json` |
| T03 Workspaces de Bun | ✅ | 05/08/2026 | [`2026-08-05-session-001`](sessions/2026-08-05-session-001.md) · commit `9f1022e` |
| T04 Topología física | ✅ | 06/08/2026 | [`2026-08-06-session-002`](sessions/2026-08-06-session-002.md) · commit `b822be9` |
| T05 Migrar código existente | ✅ | 06/08/2026 | [`2026-08-06-session-003`](sessions/2026-08-06-session-003.md) · commit `8393370` |
| T06 Ajustar imports | ✅ | 06/08/2026 | [`2026-08-06-session-004`](sessions/2026-08-06-session-004.md) · commit `9a90d00` |
| T07 Gate — dev/build | ✅ AC1 ✅ · AC2a ✅ · AC3 ✅ (AC vigentes tras ADR-0006) · AC2b fuera de T07, **pendiente** | 05/12/2026 | [`session-006`](sessions/2026-12-05-session-006.md), [`session-007`](sessions/2026-12-05-session-007.md), [`session-008`](sessions/2026-12-05-session-008.md) · commits `6bdc1a5`, `75744ed`, `d3406d9` · ver hallazgo ³ |
| T07a Corregir ruta `/api/auth/*` *(ADR-0006)* | ✅ 3/3 AC | 05/12/2026 | [`session-008`](sessions/2026-12-05-session-008.md) · commits `93b31f0`, `0a926c8` |
| T08 Husky | ✅ 2/2 AC (clon limpio + prueba negativa) | 05/12/2026 | [`session-009`](sessions/2026-12-05-session-009.md) · commits `99d7bb6`, `8eb0749` |
| T09 lint-staged + Commitlint | ✅ 3/3 AC (lint-staged solo sobre JS/TS, Q-006) | 05/12/2026 | [`session-010`](sessions/2026-12-05-session-010.md) · commits `aca42a1`…`5069770` |
| T10 Gate — pre-commit | ✅ 3/3 AC (clon aislado, desde la raíz y desde un subdirectorio, más comprobación en el repo real) | 05/12/2026 | [`session-011`](sessions/2026-12-05-session-011.md) |
| T10a Typecheck en hooks *(opción A)* | ✅ 3/3 AC · límites K1/K2 documentados | 05/12/2026 | [`session-012`](sessions/2026-12-05-session-012.md) · commit `c59e1c9` |
| T10b Caché de Turborepo y `tsconfig.base.json` | ✅ 4/4 AC (`globalDependencies`) | 05/12/2026 | [`session-013`](sessions/2026-12-05-session-013.md) · commit `cc5d189` |
| T10c Caché en el typecheck del `pre-commit` | ✅ 7/7 AC · riesgos R1/R2 documentados | 05/12/2026 | [`session-014`](sessions/2026-12-05-session-014.md) · commit `5638ab8` |
| T11 Provisionar PostgreSQL | 🟨 **D7.1–D7.8 aprobadas (2026-12-17), sin provisionar.** Neon, `aws-sa-east-1` (provisional hasta decidir el hosting de la API), Free para staging y plan de pago antes de datos reales, tope de 25 USD/mes, solo staging ([ADR-0006](../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7»). AC 0/3: faltan la cuenta, el proyecto y la instancia, que crea el propietario (pasos 1–12 de la especificación), y verificar TLS, versión, sentencias preparadas, `db:migrate` y `/health`. T25 sigue bloqueada. *(Antes: aplazada (D7); propuesta del 2026-12-14, [sesión 032](sessions/2026-12-14-session-032.md))* | __/__/____ | [`session-034`](sessions/2026-12-17-session-034.md) (decisión) |
| T12 Drizzle a Postgres *(enmienda D1)* | ✅ 4/4 AC · esquema compatible con Better Auth 1.6.23 (41 pruebas, 7 mutaciones detectadas); runtime aún en SQLite hasta T15 | 05/12/2026 | [`session-016`](sessions/2026-12-05-session-016.md) · commits `7db6751`, `0415a42`, `4bd5560` |
| T13 Generar migración inicial *(D3, D6)* | ✅ 4/4 AC · `0000_outstanding_otto_octavius.sql` revisada campo por campo (0 diferencias con el esquema); `db:migrate` sin driver hasta T14a; no se aplicó a ninguna base (T14a) | 13/12/2026 | [`session-017`](sessions/2026-12-13-session-017.md) · commits `a2c4255`, `8e6ec6c`, `f673e06` |
| T14a Aplicar migración en PostgreSQL local *(D2)* | ✅ 3/3 AC · PostgreSQL 18.7 (`compose.dev.yml`), segunda ejecución sin cambios, esquema y cascadas verificados (15 pruebas de integración, 8 mutaciones detectadas); `drizzle-kit` 0.31.10 no muestra los errores de conexión | 13/12/2026 | [`session-018`](sessions/2026-12-13-session-018.md) · commits `4b3032a`, `ce4d146`, `53b7808` |
| T14b Registro y login HTTP sobre PostgreSQL *(D2)* | ✅ 4/4 AC · 9 pruebas HTTP reales contra `apps/api` + PostgreSQL 18.7 (alta, login, sesión, logout → 200; duplicado → 422; contraseña mala → 401; sesión válida tras reiniciar la API; aislamiento, CSRF y logs sin secretos); 3 mutaciones detectadas; sin correo | 13/12/2026 | [`session-020`](sessions/2026-12-13-session-020.md) · commits `6d62682`, `3333b7f` |
| T15 Driver de Postgres *(D4)* | ✅ 3/3 AC · runtime en PostgreSQL (`postgres` + `drizzle-orm/postgres-js`, `provider: "pg"`); sin `bun:sqlite`; arranque falla con mensaje claro sin `DATABASE_URL` o sin conexión; integración: db 62, auth 5, api 4 pass sobre PostgreSQL 18.7 | 13/12/2026 | [`session-019`](sessions/2026-12-13-session-019.md) · commits `ac0fb65`, `19c75f0`, `f58b115`, `9bb2956`, `cef3523` |
| T16 Convención ULID/UUIDv7 | ✅ 3/3 AC · `generateId()` UUIDv7 (RFC 9562) sin dependencias en `packages/core`, monótono por proceso; 16 pruebas + 6 mutaciones detectadas; 600 IDs verificados en PostgreSQL 18.7 (`uuid`, versión 7, timestamp, orden); tablas de auth sin cambios | 13/12/2026 | [`session-022`](sessions/2026-12-13-session-022.md) · [DEC-001](decisions/DEC-LOG.md) · commits `bb501bf`, `cf74c27` |
| T17 `.env.example` + config Zod | ✅ 3/3 AC · esquema Zod en `packages/config` (`DATABASE_URL` postgres, `BETTER_AUTH_SECRET` ≥ 32 y no el de por defecto, `BETTER_AUTH_URL` http(s); `PORT`/`NODE_ENV` opcionales); errores sin valores; db/auth/api consumen el valor validado; `apps/api` valida antes de servir; `.env.example` sincronizado por prueba; config 35, db 62, auth 11, api 22 pass sobre PostgreSQL 18.7 | 13/12/2026 | [`session-021`](sessions/2026-12-13-session-021.md) · commits `925995f`, `5187380`, `c3bde37`, `581f757`, `1f1b3a8`, `5919d80` |
| T18 Gate — Drizzle contra Postgres | ✅ 3/3 AC + D6 · studio, generate, migrate ×2 y push (desechable, autorizado) contra PostgreSQL 18.7; errores silenciosos de `drizzle-kit migrate` corregidos (parche de `MigrateProgress` + validación T17 en `drizzle.config.ts`; 0.31.11 no los corrige); 8 pruebas CLI, 2 mutaciones detectadas | 13/12/2026 | [`session-023`](sessions/2026-12-13-session-023.md) · commits `9fa79c5`, `c81c9c4`, `8fa1a39` |
| T19 GitHub Actions | ✅ 2/2 AC · AC1: checks `lint`/`typecheck`/`build`/`test` independientes (`49205117500`). AC2: PR #4 (`49208199371`), los cuatro jobs solo procesan `@ruwaqmaqui/core`. `lint` por workspace más `//#lint:root`, con la misma cobertura (52 archivos, 97 reglas), y lint completo si cambian `package.json`/`bun.lock` de la raíz | 13/12/2026 | [`session-025`](sessions/2026-12-13-session-025.md) · [`session-026`](sessions/2026-12-13-session-026.md) · [`session-027`](sessions/2026-12-13-session-027.md) · [`session-028`](sessions/2026-12-13-session-028.md) · commits `d8fa7a6`, `c4410e1`, `7591405`, `533bbe9`, `53f7a60`, `dcd0436` |
| T20 PostgreSQL en CI | ✅ 3/3 AC · ejecución real `49205117500` (PR #1, `91d54b3`): servicio PostgreSQL 18.7 `healthy` antes del primer paso, `db:migrate` aplicada antes de las pruebas, `CI=true` 168 pass / 0 fail / 0 skip (config 35, core 16, auth 11, api 22, db 84), igual que en local; `TEST_DATABASE_URL` obligatoria en CI (D8) y enmascarada en los logs | 13/12/2026 | [`session-024`](sessions/2026-12-13-session-024.md) · [`session-026`](sessions/2026-12-13-session-026.md) · commits `c61206f`, `df8e519`, `5b9685e`, `c4410e1` |
| T21 Gate — CI | ✅ 3/3 AC · protección temporal en `dev` (4 checks obligatorios, `enforce_admins`), ya retirada. AC1: PR #2 en verde (`49206681201`). AC2: `test` en rojo y PR `BLOCKED` (PR #3 `49206820821`, PR #5 `49208215773`). AC3: fusión de la PR #5 sin `--admin` rechazada, HTTP 405 `Required status check "test" is failing.`. PRs cerradas sin fusionar, ramas borradas | 13/12/2026 | [`session-027`](sessions/2026-12-13-session-027.md) · [`session-028`](sessions/2026-12-13-session-028.md) |
| T22 Logger estructurado | ✅ 3/3 AC · `apps/api/src/logger.ts` (módulo propio, sin dependencias): JSON por línea (`level`/`time`/`msg`), redacción de secretos del entorno, URLs con credenciales y campos sensibles; arranque `Servidor iniciado` solo con `import.meta.main`; `fatal` ante base caída, `EnvError`, `uncaughtException` y `unhandledRejection`; `app.onError` y `Bun.serve.error` → 500 genérico con método y ruta; 0 `console` en `apps/api`; 25 pruebas nuevas, 18 mutaciones detectadas. Pendiente aparte: avisos de Better Auth en texto plano (resuelto en T24, `ce0f8df`) | 13/12/2026 | [`session-029`](sessions/2026-12-13-session-029.md) · commits `a87a5d6`, `832f075`, `fd6b2ed`, `9571b22`, `eb13dd8` |
| T23 Endpoint `/health` | ✅ 3/3 AC · `apps/api/src/health.ts`, fuera de `/api`: `select 1` real vía `checkDatabaseConnection()`, `200 {"status":"ok","checks":{"database":"ok"}}` / `503 {"status":"error","checks":{"database":"unavailable"}}` (fallo o más de 2 s), `no-store`, sin detalles en la respuesta, `warn` en el logger de T22; real: 200 → base detenida 503 → base restaurada 200 sin reiniciar; 13 pruebas nuevas, 8 mutaciones detectadas | 14/12/2026 | [`session-030`](sessions/2026-12-14-session-030.md) · commits `fb1dfa5`, `7413543` |
| T24 Gate — `/health` | ✅ 3/3 AC · sesión real con `docker stop`/`start` y el mismo PID (213131): `/health` 503 en 6 ms; `get-session`/`sign-in`/`sign-up` 500 genéricos; vuelta a 200 y operaciones reales (sesión previa, `sign-in`, registro) sin reiniciar; 0 conexiones tras el cierre; logs JSON sin token, email, secretos ni SQL. Defectos corregidos: SQL y parámetros en los logs de Better Auth (`d27f0d5`, `1707849`, `ce0f8df`), `connect_timeout` 10 → 3 s por el `idleTimeout` de Bun (`d8c34db`). Gate automatizado `resilience.http.test.ts` (proxy TCP, sin Docker, `8881010`); 6 mutaciones detectadas; CI `49405446810` | 14/12/2026 | [`session-031`](sessions/2026-12-14-session-031.md) |
| T25 Checklist final | ⬜ Bloqueada, sin AC verificados. *(2026-12-16, preparación: Docker corregido y validado en un entorno desechable. La imagen ya construye y arranca `apps/api/src/main.ts`, y `docker-compose.yml` usa PostgreSQL con secretos del entorno, sin SQLite. Siguen pendientes los 5 AC, los 18 ítems de los checklists y lo que depende de T11)* | __/__/____ | [`session-033`](sessions/2026-12-16-session-033.md) (preparación) |
| T26 Marcar EPIC-01 completada | ⬜ | __/__/____ | _(pendiente)_ |

**Evidencia de las tareas abiertas (verificada 2026-11-15):** T08–T10: no existe `.husky/` ni commitlint *(2026-12-05: T08–T10 y T10a cerradas: lint, format y typecheck en `pre-commit`, más Commitlint)*. T11–T18: `drizzle.config.ts` sigue con `dialect: "sqlite"`, sin `.env.example`. T19–T21: no existe `.github/`. T22–T24: no hay logger ni endpoint `/health`.

¹ **T01:** la Task Spec exige una confirmación *documentada*. No existe ese documento: `2026-08-05-session-001.md` declara que T01 y T02 "se ejecutaron y reportaron antes de que este requisito de logging se estableciera", y no se reconstruyen retroactivamente. Se marca como cerrada por esa declaración y porque T02–T06 se construyeron encima con éxito.

² **Hallazgo previo a T07 (verificado 2026-11-15, sin corregir en esta sesión por estar fuera del alcance documental):**
- `bun run typecheck` **falla** con `TS2688: Cannot find type definition file for 'bun-types'` (falta `node_modules/bun-types`, aunque `@types/bun` sí está instalado). La sesión 004 lo registró como exit 0, así que parece una regresión del entorno local de dependencias, no del código. Hay que comprobarlo con una instalación limpia al ejecutar T07.
- `bun run format` (oxfmt `--check`) **falla** en 122 archivos ya existentes, 112 de ellos en `docs/`. Los archivos Markdown nuevos de la sesión 005 sí se formatearon con oxfmt.
- `bun run lint` y `bun run build` pasan.
- *Corrección 2026-12-05 ([sesión 009](sessions/2026-12-05-session-009.md)):* entre `75744ed` y `9bf9eb7`, `format` daba 123 archivos, no 122: `turbo.json` se desformateó en `75744ed`. Corregido; vuelve a 122.
- *Hallazgo 2026-12-05 ([sesión 010](sessions/2026-12-05-session-010.md)):* `bun run lint` nunca cargó `oxlint.json` (Oxlint solo descubre `.oxlintrc.json`), así que las reglas del proyecto no se aplicaban. Corregido con `-c oxlint.json` (`2e5dcbd`). El repositorio pasa con las reglas activas.
- *Hallazgo 2026-12-05 ([sesión 012](sessions/2026-12-05-session-012.md)):* la caché de Turborepo **no se invalida** al cambiar `packages/config/tsconfig.base.json` (no está declarada como dependencia ni en `globalDependencies`): `turbo run typecheck` dio `4 cached`, exit 0, con errores reales. El hook usa `--force`; `bun run typecheck` a mano y en el futuro CI siguen expuestos. **Resuelto en T10b** (`cc5d189`, `globalDependencies`): sin `--force`, ahora da `0 cached`, rc 2.

> **Actualización 2026-12-05 ([sesión 006](sessions/2026-12-05-session-006.md)):** la regresión de `typecheck` está **resuelta** (`6bdc1a5`). La causa era de configuración, no del entorno: con workspaces, Bun 1.3 usa el linker `isolated` y `bun-types` (dependencia transitiva) no queda en `node_modules/`; el `tsconfig` base ahora referencia `@types/bun` (`"types": ["bun"]`). `bun run format` sigue fallando en los 122 archivos heredados (sin cambios).

³ **Gate T07 (verificado 2026-12-05):**
- **AC1 ✅** `bun run dev` arranca `api` (`:3000`) y `web` (`:5173`), tras corregir dos regresiones de T05/T06: el strict env mode de Turborepo descartaba las variables de entorno (`75744ed`) y `apps/api` no cargaba el `.env` raíz (`d3406d9`).
- **AC3 ✅** `bun run build` genera `apps/web/dist/client` y `bun run start` lo sirve (`GET /` y assets 200).
- **AC2 🟥** El registro/login nunca funcionó, tampoco antes de la reorganización: formularios sin handler, `/api/auth/*` responde 404 (patrón `**` de Hono) y el esquema es incompatible con better-auth (desde `3969eb5`). No hay regresión, pero tampoco flujo que verificar. Decisión: **Q-005**.
- **Actualización (sesión 007): Q-005 resuelta por [ADR-0006](../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md).** AC2 se separa en dos:
  - **AC2a ⬜**: transporte por el proxy `/api` contra un endpoint operativo. Se ha demostrado que el proxy reenvía (API detenida → 502), pero ningún endpoint bajo `/api` responde 2xx. Depende de **T07a**.
  - **AC2b, fuera de T07**: la autenticación funcional sigue **pendiente**, repartida así: enrutamiento → T07a; CORS (hoy inerte, latente) → EPIC-02 US-02.2.1; esquema compatible con Better Auth → T12 (enmienda propuesta); validación sobre PostgreSQL → T14 (enmienda propuesta); formularios, cliente de auth y pruebas de integración → Task Spec futura de EPIC-02.
- **Actualización (sesión 008): T07a ejecutada.** La ruta pasa de `/api/auth/**` a `/api/auth/*` y CORS no se toca. Se añaden 4 pruebas con `bun test`.
  - `fetch("/api/auth/ok")` desde la web en Chromium → 200 `{"ok":true}` por el proxy.
  - Con la API detenida → 502.
  - Ninguna respuesta lleva `Access-Control-Allow-Origin`.
  - **AC2a ✅ → T07 cerrada.**
  - Efecto conocido: `sign-up/email` pasa de 404 a 422 por el esquema (AC2b, pendiente).

---

## Historial de cierre (registro permanente, nunca se elimina)

_(vacío — se añade una línea por cada Fase o Épica cerrada, en orden cronológico, y permanece aquí de forma indefinida)_

| Fecha | Ítem cerrado | Responsable de la revisión final |
|---|---|---|
| — | — | — |

## Referencias cruzadas
- `docs/execution/01-product-backlog.md` (fuente de la lista de épicas — este tracker no la reemplaza, la complementa con estado temporal)
- `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`
- `docs/execution/09-task-specifications/`
- `docs/development/IMPLEMENTATION_SESSION_TEMPLATE.md` (fuente de cada actualización de estado)
