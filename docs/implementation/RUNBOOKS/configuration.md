# Runbook · Configuración y variables de entorno

Desde T17, todas las variables de entorno del runtime se validan con un único esquema Zod en `packages/config/src/env.ts`. La plantilla documentada es `.env.example`, en la raíz. Convención de nombres: `docs/architecture/07-convenciones/nombres.md`.

## Variables

| Variable               | Obligatoria  | Regla                                                                                                                                  | Por defecto                                        | La usa                                                |
| ---------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| `DATABASE_URL`         | Sí           | URL `postgres://` o `postgresql://` con host                                                                                           | —                                                  | `packages/db` (y `drizzle-kit`)                       |
| `BETTER_AUTH_SECRET`   | Sí           | ≥ 32 caracteres y distinto del secreto por defecto de Better Auth                                                                      | —                                                  | `packages/auth`                                       |
| `BETTER_AUTH_URL`      | Sí           | URL `http://` o `https://`, sin usuario ni contraseña                                                                                  | —                                                  | `packages/auth`                                       |
| `PORT`                 | No           | Entero 1–65535                                                                                                                         | `3000`                                             | `apps/api`                                            |
| `NODE_ENV`             | No           | `development`, `test` o `production`                                                                                                   | `development`                                      | `apps/api`, `packages/auth`                           |
| `CORS_ALLOWED_ORIGINS` | No           | Orígenes exactos separados por comas (`esquema://host[:puerto]`), sin comodines, ruta ni barra final; en `production`, solo `https://` | vacía (ninguno adicional)                          | `apps/api` (CORS), `packages/auth` (`trustedOrigins`) |
| `TEST_DATABASE_URL`    | Solo pruebas | Misma regla que `DATABASE_URL`, y además solo `localhost`, `127.0.0.1` o `::1`                                                         | — (sin ella, las pruebas de integración se omiten) | `@ruwaqmaqui/db/testing`                              |

Mínimo del secreto: la especificación de T17 no fija ninguna cifra. Se toman los 32 caracteres que recomienda Better Auth 1.6 (por debajo de esa longitud solo avisa). El secreto por defecto de Better Auth (`better-auth-secret-1234…`, 39 caracteres) se rechaza de forma expresa, porque supera esa longitud.

## Dónde y cuándo se valida

Cada consumidor valida solo lo que usa, con las reglas del mismo esquema (no hay reglas duplicadas):

| Consumidor      | Función                                                                    | Momento                                                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`      | `loadServerEnv()` en `apps/api/src/env.ts`, **primer import** de `main.ts` | Antes de cargar `auth`, `db` u otros módulos y antes de escuchar. Si algo falla, informa de **todas** las variables inválidas a la vez y el proceso termina con exit ≠ 0. |
| `packages/db`   | `loadDatabaseEnv()`                                                        | Al importar el módulo. postgres.js no conecta al importar; `checkDatabaseConnection()` comprueba la conexión al arrancar.                                                 |
| `packages/auth` | `loadAuthEnv()`                                                            | Al importar el módulo. `secret` y `baseURL` se pasan **explícitos** a `betterAuth()`, que nunca llega a usar su secreto por defecto.                                      |

Los errores (`EnvError`) nombran la variable y la regla incumplida, pero nunca repiten el valor recibido, que puede llevar una contraseña o un secreto. Ejemplo:

```
EnvError: Configuración de entorno inválida (ver .env.example):
  - Falta DATABASE_URL: define la URL de PostgreSQL (postgres://usuario:contraseña@host:puerto/base).
  - BETTER_AUTH_SECRET debe tener al menos 32 caracteres (openssl rand -hex 32).
```

Una variable vacía (`VAR=`) cuenta como ausente.

## Preparar el entorno local

```bash
cp .env.example .env            # .env y .env.* están en .gitignore (salvo .env.example)
openssl rand -hex 32            # pégalo en BETTER_AUTH_SECRET
# DATABASE_URL: ver RUNBOOKS/database.md (PostgreSQL local con compose.dev.yml)
```

`.env.example` copiado tal cual **no arranca**: `BETTER_AUTH_SECRET` va vacío a propósito, porque cualquier valor de ejemplo sería un secreto público. También puedes no crear `.env` y exportar las variables en el shell (`RUNBOOKS/local-development.md`). `bun --env-file` ignora un `.env` inexistente y `turbo dev` deja pasar las cinco variables del runtime.

## Añadir una variable nueva

1. Añádela al esquema de `packages/config/src/env.ts`: obligatoria sin valor por defecto, u opcional con un valor por defecto seguro, y con un mensaje que no incluya el valor.
2. Léela del objeto validado, nunca con `process.env.X` en el código.
3. Documéntala en `.env.example`. `packages/config/src/env-example.test.ts` falla si `.env.example` y el esquema no declaran las mismas variables.
4. Si debe llegar a `turbo dev`, añádela a `passThroughEnv` en `turbo.json`.
5. Actualiza la tabla de este runbook.

## Excepciones conocidas

- `drizzle.config.ts` lee `DATABASE_URL` directamente: es configuración de `drizzle-kit`, no del runtime. `db:generate` no la necesita y debe funcionar sin ella. Si está definida, se valida con la misma regla (`postgresUrlCheck`) desde T18; los errores de `db:migrate` están en `RUNBOOKS/migrations.md`.
- Las pruebas leen `TEST_DATABASE_URL` mediante `@ruwaqmaqui/db/testing`, con la regla de URL del esquema y además el filtro de host local. No leen nunca `DATABASE_URL`.

## Pruebas

```bash
bun --cwd=packages/config test   # esquema y sincronía con .env.example (sin infraestructura)
bun --cwd=packages/auth test     # Better Auth rechaza configuración inválida o por defecto
bun --cwd=apps/api test          # el servidor no arranca con configuración inválida
```

## Referencias

- `docs/execution/09-task-specifications/T17-env-config.md`
- `RUNBOOKS/local-development.md`, `RUNBOOKS/database.md`, `RUNBOOKS/authentication.md`

## Orígenes de confianza (CORS y CSRF, US-02.2.1)

`resolveAllowedOrigins()` (`packages/config`) calcula **una sola lista**, que usan el CORS de `apps/api` y los `trustedOrigins` de Better Auth:

| Entorno       | Orígenes                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `development` | Origen de `BETTER_AUTH_URL` + `CORS_ALLOWED_ORIGINS` + Vite (`http://localhost:5173`, `http://127.0.0.1:5173`) |
| `test`        | Origen de `BETTER_AUTH_URL` + `CORS_ALLOWED_ORIGINS`                                                           |
| `production`  | Origen de `BETTER_AUTH_URL` + `CORS_ALLOWED_ORIGINS` (solo `https://`)                                         |

Si la web se sirve desde la propia API (como ahora), no hace falta definir `CORS_ALLOWED_ORIGINS`. Solo es necesaria si la web vive en otro origen, por ejemplo `https://www.dominio` con la API en `https://api.dominio`. Una lista inválida impide arrancar `apps/api` y cargar Better Auth.
