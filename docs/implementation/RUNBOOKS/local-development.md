# Runbook · Desarrollo local del día a día

## Base de datos (PostgreSQL, desde T15)

`apps/api` necesita `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` y una base PostgreSQL migrada; sin ellas no arranca. Desde T17 las valida al inicio y, si falta o es inválida alguna, enumera todas las variables a corregir (ver `RUNBOOKS/configuration.md`). SQLite ya no se usa.

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"   # local y desechable
docker compose -f compose.dev.yml up -d --wait
export DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@127.0.0.1:55432/ruwaqmaqui_dev"
bun run db:migrate
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)" BETTER_AUTH_URL="http://127.0.0.1:3000"
bun run dev:server
```

Para probar el registro, el login y la sesión a mano, ver `RUNBOOKS/authentication.md`.

No hace falta `.env`: si no existe, Bun lo ignora y toma las variables del shell (`turbo dev` deja pasar `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PORT` y `NODE_ENV`). Para usar un archivo, `cp .env.example .env` y rellénalo: `.env` y `.env.*` están en `.gitignore`. Las pruebas que no necesitan base de datos se ejecutan sin infraestructura. Las de integración necesitan `TEST_DATABASE_URL` (ver `RUNBOOKS/migrations.md`).

## Comandos frecuentes

| Acción                        | Comando                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Levantar todo (api + web)     | `bun run dev`                                                                                                       |
| Levantar solo el servidor     | `bun run dev:server`                                                                                                |
| Levantar solo el cliente      | `bun run dev:client`                                                                                                |
| Lint de todo el monorepo      | `bun run lint` (una pasada) o `bunx turbo run lint lint:root` (por paquete más los archivos de la raíz, como en CI) |
| Lint de un paquete específico | `bunx turbo run lint --filter=<módulo>`                                                                             |
| Typecheck                     | `bunx turbo run typecheck`                                                                                          |
| Tests de todo el monorepo     | `bunx turbo run test`                                                                                               |
| Tests de un módulo específico | `bunx turbo run test --filter=<módulo>`                                                                             |
| Formatear                     | `bun run format:fix`                                                                                                |
| Build completo                | `bun run build`                                                                                                     |

## Health check (`GET /health`, desde T23)

`apps/api` responde en `/health`, fuera de `/api`, sin autenticación y con `Cache-Control: no-store`. Ejecuta una consulta real (`select 1`) contra PostgreSQL, con un máximo de 2 s:

| Estado                                         | Código | Cuerpo                                                   |
| ---------------------------------------------- | ------ | -------------------------------------------------------- |
| Base accesible                                 | `200`  | `{"status":"ok","checks":{"database":"ok"}}`             |
| Base caída, inaccesible o sin respuesta en 2 s | `503`  | `{"status":"error","checks":{"database":"unavailable"}}` |

```bash
curl -i http://localhost:3000/health   # con PORT por defecto
```

La respuesta nunca incluye host, usuario, URL ni el error. El motivo de un `503` se registra en el log JSON como `warn` («Health check: PostgreSQL no disponible»), con la redacción de secretos de T22. Cuando la base vuelve, el endpoint responde `200` sin reiniciar la API.

Durante una caída (gate T24):

- las operaciones de autenticación responden `500` con un cuerpo genérico;
- con una base que acepta conexiones pero no responde, fallan en unos 6 s (`CONNECT_TIMEOUT_SECONDS = 3` en `packages/db`);
- al volver la base, funcionan sin reiniciar la API.

Todos los registros, también los de Better Auth, salen en JSON y sin SQL ni parámetros. Prueba reproducible, sin Docker: `apps/api/src/resilience.http.test.ts` (requiere `TEST_DATABASE_URL`).

## Trabajar en un módulo específico

Usa siempre el filtro de Turborepo para no esperar al monorepo completo en cada verificación:

```bash
bunx turbo run lint typecheck test --filter=<módulo>
```

Esto es válido tanto para un módulo (`modules/catalog`) como para un paquete (`packages/core`) o una app (`apps/web`).

## Antes de cada commit (aunque el commit lo haga OpenCode, no Claude — ver `docs/development/WORKFLOW.md`)

`bun install` instala los hooks de Husky (script `prepare`). Bun tiene que estar en el `PATH` del shell que hace el commit; si no está, el hook falla y bloquea el commit.

| Hook         | Qué hace                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Configuración                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `pre-commit` | 1) lint-staged ejecuta `oxlint -c oxlint.json --deny-warnings` y después `oxfmt --write` **solo sobre los archivos JS/TS en stage** (`*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}`). Una violación de Oxlint bloquea el commit; el formato se aplica y se vuelve a poner en stage. 2) `bun run typecheck` comprueba todo el monorepo usando la caché de Turborepo (solo recalcula los paquetes cambiados y sus dependientes); un error de tipos bloquea el commit (~1–2,5 s con caché, ~5 s sin ella) | clave `lint-staged` de `package.json`; script `typecheck` |
| `commit-msg` | Commitlint valida el mensaje con Conventional Commits (`@commitlint/config-conventional`, sin personalizar)                                                                                                                                                                                                                                                                                                                                                                                 | `commitlint.config.js`                                    |

- Los archivos `.md` y `.json` en stage **no** pasan por lint-staged ([Q-006](../../product/open-questions.md)). Usa `bun run format` / `format:fix` para ellos.
- El typecheck del hook revisa el **árbol de trabajo**, no solo el stage. Un cambio con errores de tipos fuera del stage bloquea el commit aunque no se vaya a commitear, y un error en stage que solo está corregido fuera del stage no se detecta. Haz stage de todo o guarda aparte lo que no vas a commitear.
- Los hooks no ejecutan tests: compruébalos a mano con `bunx turbo run test`.
- `HUSKY=0 git commit …` omite los hooks. Úsalo solo con motivo explícito.

Para comprobar a mano lo mismo que el `pre-commit` sobre lo que tienes en stage:

```bash
bunx --bun lint-staged
```

## Regenerar rutas de TanStack Router

Tras añadir o modificar una ruta en `apps/web/src/routes/`:

```bash
bun run gen:routes
```

## Drizzle Studio (inspección visual de la base de datos)

```bash
bun run db:studio
```

## Referencias

- `docs/architecture/00-principios.md` (principio 1, monorepo modular con Turborepo)
- `RUNBOOKS/database.md`, `RUNBOOKS/troubleshooting.md`
