# Runbook · Troubleshooting

Problemas conocidos y su solución directa. Si el problema que tienes no está aquí, resuélvelo y añádelo — este runbook crece con cada incidente real.

## "CORS bloqueado" o 403 `origin_not_allowed`

**Síntoma:** el navegador bloquea la respuesta por CORS, o `/api/*` responde 403 `{"error":"origin_not_allowed"}`.
**Causa probable:** la petición sale de un origen que no es de confianza. Desde US-02.2.1, `apps/api` solo acepta el origen de `BETTER_AUTH_URL`, los de `CORS_ALLOWED_ORIGINS` y, en `development`, los de Vite (`localhost:5173` y `127.0.0.1:5173`). Ver `RUNBOOKS/configuration.md`.
**Solución:**

- En desarrollo, usa la web de Vite (`bun run dev`) con `NODE_ENV=development`, o llama por rutas relativas `/api/...`.
- Si la web vive en otro origen, añádelo a `CORS_ALLOWED_ORIGINS` exactamente (sin barra final; en producción, `https://`).
- Nunca uses un comodín: el esquema lo rechaza.

## El proxy de Vite no encuentra `/api`

**Síntoma:** peticiones a `/api/**` desde `apps/web` fallan en desarrollo.
**Causa probable:** `apps/api` no está corriendo, o el proxy de `vite.config.ts` apunta a un puerto distinto al real.
**Solución:** confirmar que `bun run dev:server` está activo y que el puerto coincide con el proxy configurado.

## Una migración falla por tipo de columna incompatible

**Síntoma:** `bun run db:generate` genera SQL inesperado o `bun run db:migrate` falla al aplicarlo.
**Causa probable:** un tipo de columna pensado para SQLite (ej. `integer` con `mode: boolean`) sin su equivalente correcto en PostgreSQL.
**Solución:** revisar el tipo de columna en el esquema TypeScript contra el tipo nativo de Postgres esperado — ver `docs/execution/09-task-specifications/T12-drizzle-postgres.md` como referencia del caso ya resuelto una vez.

## Un test de integración falla por PostgreSQL no disponible

**Síntoma:** pruebas de `infrastructure/` fallan con error de conexión.
**Causa probable:** el contenedor de PostgreSQL local no está corriendo, o el servicio de PostgreSQL en CI no tiene healthcheck configurado.
**Solución local:** `docker compose -f compose.dev.yml up -d --wait` (con `POSTGRES_PASSWORD` exportada; ver `RUNBOOKS/migrations.md`). **Solución en CI:** ver `docs/execution/09-task-specifications/T20-postgres-en-ci.md` (el servicio debe tener healthcheck antes de que las pruebas arranquen).

## Un import viola el lint de fronteras entre módulos

**Síntoma:** CI falla con un error de la regla de límites de importación.
**Causa probable:** un módulo está importando las capas internas de otro (`modules/x/domain` en vez de `modules/x` como paquete) o un acoplamiento síncrono no listado en `docs/architecture/03-dependencias/dependencias-permitidas.md`.
**Solución:** nunca se suprime la regla de lint para "que pase" — se corrige el import para usar el `index.ts` público del módulo destino, o se documenta la excepción en `dependencias-permitidas.md` **antes** de mantener el import.

## El endpoint `/health` reporta sano con la base de datos caída

**Síntoma:** `/health` responde `200` pero la aplicación realmente no puede operar.
**Causa probable:** el health check no ejecuta una consulta real contra la base de datos, solo confirma que el proceso está vivo.
**Solución:** ver `docs/execution/09-task-specifications/T23-health-check.md` — el chequeo debe ejecutar algo equivalente a `SELECT 1`, no solo comprobar que la variable de conexión existe.

## Un commit no se bloquea pese a tener lint roto

**Síntoma:** un commit con una violación de Oxlint llega igual.
**Causa probable:** Husky no está instalado en esta máquina (falta el script `prepare`, o no se ejecutó `bun install` tras clonar).
**Solución:** `bun install` de nuevo; confirmar la existencia de `.husky/pre-commit`. Ver `docs/execution/09-task-specifications/T08-husky.md`.

## Referencias

- `docs/execution/09-task-specifications/` (la mayoría de estos casos ya fueron resueltos una vez durante EPIC-01 — sus specs documentan la causa raíz original)
- `RUNBOOKS/bootstrap-project.md`, `RUNBOOKS/database.md`
