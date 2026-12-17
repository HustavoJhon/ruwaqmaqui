# EPIC-01 · Infraestructura técnica base

**Fase:** 0 — Fundación · **Prioridad:** Must · **Complejidad agregada:** L
**Dependencias:** ninguna — es el punto de partida
**Objetivo de negocio:** ninguna capacidad de producto puede construirse de forma sostenible sobre el scaffold actual (servidor de un archivo, SQLite, sin CI, sin tests). Esta épica corrige exactamente las tres correcciones "cámbialo ya" de la Arquitectura Técnica antes de tocar dominio.
**Trazabilidad:** `ARQ §01` `ARQ §04` `ARQ §06` `ARQ §14` `BP §09`

## Features

### FEAT-01.1 · Monorepo y tooling

Turborepo + workspaces de Bun, estructura `apps/ · modules/ · packages/` (`ARQ §04`), Husky + lint-staged + Commitlint sobre el Oxlint/Oxfmt ya existente.

#### US-01.1.1 · Configurar el monorepo
Como desarrollador, quiero un monorepo con Turborepo configurado, para poder trabajar en múltiples paquetes con caché de builds y grafo de tareas afectadas.

**Criterios de aceptación**
- Given el repositorio actual, when se ejecuta el build del monorepo, then solo se reconstruyen los paquetes afectados por el cambio.
- Given la estructura `apps/ modules/ packages/` definida en `ARQ §04`, when se agrega un nuevo módulo, then sigue la convención de carpetas documentada sin necesidad de reconfigurar Turborepo.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** ninguna
**Trazabilidad:** `ARQ §04` `ARQ §12`

#### US-01.1.2 · Hooks de pre-commit
Como desarrollador, quiero hooks de pre-commit con lint, format y typecheck, para no poder commitear código que rompería el pipeline de CI.

**Criterios de aceptación**
- Given un commit con una violación de Oxlint, when se intenta commitear, then el commit se bloquea con el error específico.
- Given un mensaje de commit que no sigue Conventional Commits, when se intenta commitear, then Commitlint lo rechaza.

**Complejidad:** S · **Prioridad:** Should · **Dependencias:** US-01.1.1
**Trazabilidad:** `ARQ §12`

### FEAT-01.2 · Migración de base de datos a PostgreSQL

La corrección más urgente de toda la Arquitectura Técnica (`ARQ §06`, `ARQ §17`).

#### US-01.2.1 · Migrar el esquema actual a PostgreSQL gestionado
Como equipo técnico, quiero migrar el esquema de autenticación actual (SQLite) a PostgreSQL gestionado, para soportar concurrencia real de escritura antes de que exista un solo usuario en producción.

**Criterios de aceptación**
- Given el esquema actual de `users/sessions/accounts/verifications`, when se migra a PostgreSQL vía Drizzle, then las migraciones aplican sin pérdida de datos en un entorno de prueba.
- Given la nueva conexión, when el servidor arranca, then usa el dialecto `postgres` de Drizzle sin cambios en el código de acceso a datos más allá de configuración.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** ninguna
**Trazabilidad:** `ARQ §06` `ARQ §17` `ARQ §18(ADR-002)`

#### US-01.2.2 · Adoptar ULID/UUIDv7 como estrategia de identificadores
Como equipo técnico, quiero que las tablas nuevas usen ULID/UUIDv7 en vez de texto arbitrario, para que los identificadores sean ordenables por tiempo y seguros de exponer en URLs públicas.

**Criterios de aceptación**
- Given una tabla nueva creada a partir de esta historia, when se inserta un registro, then su ID es un ULID/UUIDv7 válido.

**Complejidad:** S · **Prioridad:** Should · **Dependencias:** US-01.2.1
**Trazabilidad:** `ARQ §06`

### FEAT-01.3 · CI/CD básico

#### US-01.3.1 · Pipeline de GitHub Actions
Como equipo técnico, quiero un pipeline que corra lint, typecheck, tests y build en cada PR, para bloquear código roto antes de mergear a `main`.

**Criterios de aceptación**
- Given un PR abierto, when el pipeline corre, then reporta el estado de lint/typecheck/test/build como checks individuales.
- Given un test que falla, when se intenta mergear, then el merge queda bloqueado hasta corregirlo.

**Complejidad:** M · **Prioridad:** Must · **Dependencias:** US-01.1.1
**Trazabilidad:** `ARQ §14`

### FEAT-01.4 · Observabilidad mínima

#### US-01.4.1 · Logs estructurados y health check
Como equipo técnico, quiero logs estructurados y un endpoint `/health` por servicio, para detectar caídas y errores tempranamente.

**Criterios de aceptación**
- Given el servidor corriendo, when se solicita `/health`, then responde 200 con el estado de sus dependencias críticas (base de datos).
- Given un error no controlado, when ocurre, then se registra en formato estructurado (no `console.log` plano).

**Complejidad:** S · **Prioridad:** Should · **Dependencias:** US-01.2.1
**Trazabilidad:** `ARQ §15`

## Checklist técnico (EPIC-01)

- [ ] Monorepo con Turborepo funcional, build incremental verificado
- [ ] PostgreSQL gestionado provisionado en al menos un entorno (dev/staging) *(2026-12-17: D7.1–D7.8 aprobadas: Neon, `aws-sa-east-1` provisional y solo staging ([ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) «Resolución de D7», [sesión 034](../../development/sessions/2026-12-17-session-034.md)). Sin provisionar: falta que el propietario cree la cuenta y la instancia, y verificarla)*
- [ ] Migraciones de Drizzle aplicadas y versionadas en `packages/db/migrations/` (ADR-0006 D3; la carpeta raíz `drizzle/` se retiró en T13). *2026-12-13: aplicadas y verificadas en PostgreSQL 18 local y desechable (T14a); falta aplicarlas en un entorno dev/staging (T11, aplazada)* *(2026-12-17: D7 aprobada; T11 sigue sin provisionar)*
- [ ] Pipeline de CI verde en la rama principal
- [ ] Hooks de pre-commit probados por al menos dos desarrolladores distintos
- [x] Variables de entorno documentadas con esquema tipado (Zod), sin secretos en el repositorio *(T17, 2026-12-13: `packages/config/src/env.ts` + `.env.example`; ver `RUNBOOKS/configuration.md`)*

## Checklist QA (EPIC-01)

- [ ] Un build limpio desde cero (`bun install && bun run build`) completa sin errores
- [ ] Un commit con lint roto es rechazado localmente antes de llegar a CI
- [ ] El pipeline de CI falla visiblemente ante un test roto introducido a propósito (prueba de humo del propio pipeline)
- [ ] `/health` responde correctamente con la base de datos caída (degradación controlada, no crash)
