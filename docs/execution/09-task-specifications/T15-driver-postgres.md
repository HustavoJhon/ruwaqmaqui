# T15 · Actualizar la conexión de base de datos al driver de PostgreSQL

> **Enmienda aprobada (2026-12-05, [ADR-0006](../../architecture/decisions/ADR-0006-separacion-ac2-gate-t07.md) §Resolución, decisiones D2, D4 y D8).** Depende de **T14a** (no de T14 entera) y bloquea **T14b**. Driver elegido: `postgres` (postgres.js) con `drizzle-orm/postgres-js`, declarado en `packages/db/package.json`. En la misma tarea: `provider: "pg"` en el adaptador de Better Auth, el esquema activo pasa a `packages/db/schema/identity.ts`, la conexión falla con un mensaje claro si falta `DATABASE_URL`, el cliente se exporta para poder cerrarlo, y `apps/api/src/main.test.ts` deja de usar `":memory:"`. SQLite se elimina solo después de verificar la conexión PostgreSQL. Prevalece sobre el texto original donde lo contradiga; el texto original se conserva como registro.

## Resultado (2026-12-13)

**PostgreSQL es el runtime activo; SQLite deja de serlo.** Verificado en la [sesión 019](../../development/sessions/2026-12-13-session-019.md) contra PostgreSQL 18.7 desechable (`compose.dev.yml`).

- [x] Sin `bun:sqlite` en el código de aplicación: `grep` en `packages/` y `apps/` da 0 resultados. La única mención a SQLite es la prueba que comprueba que la ruta antigua `/data/sqlite.db` se rechaza.
- [x] `apps/api` arranca conectado a PostgreSQL:
  - antes de servir, `checkDatabaseConnection()` responde y queda 1 conexión abierta; `GET /api/auth/ok` → 200;
  - con `SIGTERM` sale con 0 y deja 0 conexiones;
  - sin `DATABASE_URL`, o con una URL inválida o inaccesible, no arranca y el mensaje es claro, sin credenciales.
- [x] `db.select().from(users).limit(1)` responde (`[]`), tanto a mano como en la prueba `packages/db/src/index.test.ts`.

Puntos de la enmienda, también cumplidos:
- driver `postgres` con `drizzle-orm/postgres-js`;
- `provider: "pg"`, comprobado en `packages/auth/src/auth.test.ts`;
- el esquema activo es `schema/identity.ts`;
- falla con un mensaje claro si falta `DATABASE_URL`;
- se exportan `client` y `closeDatabase()`;
- `main.test.ts` ya no usa `":memory:"`;
- `src/schema.ts` (SQLite) se eliminó **después** de verificar la conexión (commit aparte).

Commits: `4481ef0`, `ac0fb65`, `19c75f0`, `2222cf5`, `f58b115`, `9bb2956`, `cef3523`.

T14b (registro y login por HTTP) **no** se ha iniciado.

## Objetivo
Reemplazar la conexión actual (`drizzle-orm/bun-sqlite` + `bun:sqlite`) en `packages/db` por el driver de PostgreSQL correspondiente, eliminando toda referencia residual a SQLite del código de aplicación.

## Contexto
Conexión actual (`packages/db`, tras reubicación de T05):
```
import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
const sqlite = new Database(DATABASE_URL);
sqlite.run("PRAGMA journal_mode = WAL");
export const db = drizzle(sqlite, { schema });
```
Esta tarea la reemplaza por el driver de Postgres de Drizzle (`drizzle-orm/node-postgres`, `drizzle-orm/postgres-js` u otro equivalente compatible con Bun, a elegir en el momento de implementación siguiendo la compatibilidad ya validada en T14).

## Justificación
T12-T14 cambiaron el esquema y la migración; esta tarea cambia el código de conexión en tiempo de ejecución — es el punto donde la aplicación deja de hablar con SQLite de verdad, no solo a nivel de configuración de Drizzle Kit.

## Entradas
- Conexión actual en `packages/db` (post-T05).
- Driver de Postgres validado como compatible en T14.
- Variable de entorno `DATABASE_URL` (ajustada formalmente en T17, pero ya necesaria en forma preliminar para esta tarea).

## Salidas esperadas
- `packages/db` exporta una instancia de Drizzle conectada a PostgreSQL, sin ninguna importación de `bun:sqlite` restante.
- El pool/cliente de conexión configurado de forma razonable para el entorno (sin necesidad de ajuste fino de rendimiento en esta tarea — eso queda fuera de alcance de EPIC-01).

## Dependencias
- T14 completada (driver validado como funcional contra el esquema real).

## Archivos que probablemente serán creados o modificados
- `packages/db/src/index.ts` (o equivalente) — conexión reescrita
- `package.json` de `packages/db` (nueva dependencia del driver de Postgres elegido, eliminación de dependencia de `bun:sqlite` si aplicara como paquete explícito)

## Riesgos específicos
- Dejar una importación de `bun:sqlite` olvidada en algún archivo no revisado — el Definition of Done de EPIC-01 exige explícitamente "no queda ninguna referencia activa a SQLite en el código de aplicación" (`docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md`, §7); debe verificarse con una búsqueda exhaustiva, no solo revisar el archivo principal de conexión.

## Acceptance Criteria
- [ ] Given `packages/db`, when se busca `bun:sqlite` en todo el código de aplicación (excluyendo historial de Git), then no hay ninguna coincidencia.
- [ ] Given la nueva conexión, when `apps/api` arranca, then se conecta exitosamente a PostgreSQL (local en esta etapa, dado que T11 puede seguir en curso).
- [ ] Given la conexión activa, when se ejecuta una consulta simple a través de Drizzle (ej. `db.select().from(users).limit(1)`), then responde correctamente.

## Definition of Done
- Ninguna referencia a SQLite en el código de aplicación activo.
- Conexión a PostgreSQL funcional y verificada con al menos una consulta real.

## Estrategia de pruebas
Reutiliza la validación de integración de T14 (flujo de auth completo) ahora contra la conexión definitiva de la aplicación, no solo contra la base de datos migrada de forma aislada.

## Validación manual
`grep -r "bun:sqlite"` sobre todo el monorepo debe devolver cero resultados fuera del historial de Git; ejecución del flujo de auth completo (igual que en T14) ahora usando el código de conexión real de la aplicación.

## Rollback
Revertir `packages/db` a la conexión SQLite anterior — posible mientras T11-T18 no se hayan cerrado formalmente y no exista ya un entorno real dependiendo de la conexión Postgres.

## Artefactos esperados
`packages/db` con conexión a PostgreSQL, sin residuos de SQLite en el código de aplicación.

## Referencias cruzadas
- Implementation Plan: `docs/execution/08-implementation-plans/EPIC-01-implementation-plan.md` (§1 T15; §7, criterio "no queda ninguna referencia activa a SQLite")
- Épica: `docs/execution/02-epicas/EPIC-01-infraestructura-base.md` (US-01.2.1)
- Arquitectura: `docs/architecture/09-migraciones/estrategia-migraciones.md`
