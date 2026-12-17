# Runbook · Imagen de producción con Docker

## Qué es cada archivo

| Archivo              | Representa                                                                                                                    | Base de datos                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `Dockerfile`         | Imagen de producción de `apps/api` (`NODE_ENV=production`), que sirve también la web compilada (`apps/web/dist/client`)       | Ninguna: recibe `DATABASE_URL` al arrancar                  |
| `docker-compose.yml` | Ejecución local de esa imagen, con `restart` y `healthcheck` sobre `/health`. No es el entorno de desarrollo ni un despliegue | Externa. En un entorno real, el PostgreSQL gestionado (T11) |
| `compose.dev.yml`    | PostgreSQL 18.7 local y desechable para desarrollo y pruebas (D5)                                                             | El propio servicio `postgres`                               |

Desarrollo del día a día: `bun run dev` con `compose.dev.yml` (ver `RUNBOOKS/local-development.md`). La imagen no se usa para desarrollar.

## La imagen

- `oven/bun:1.3.14`, la versión de `packageManager`, igual que CI.
- El build instala los workspaces con `bun install --frozen-lockfile` (aplica `patches/`), ejecuta `bun run lint` y `bun run build`. Si el lint falla, no hay imagen.
- El runner lleva solo dependencias de producción (`--production --ignore-scripts`: el único script es `prepare`, de Husky), el código fuente y la web compilada.
- Punto de entrada: `bun apps/api/src/main.ts`, el mismo que `bun run start`, sin shell intermedio. Bun es el PID 1: con `SIGTERM` cierra el pool de PostgreSQL y sale con código 0.
- `.dockerignore` excluye `node_modules` y `dist` de cualquier workspace, `.git`, `.env` y `.env.*` (salvo `.env.example`). La imagen no contiene credenciales.

## Variables

Obligatorias, sin valor por defecto. Compose no arranca si falta alguna, y nunca se escriben en archivos versionados:

| Variable             | Valor                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | PostgreSQL **accesible desde el contenedor**: `127.0.0.1` es el propio contenedor, no el host |
| `BETTER_AUTH_SECRET` | Aleatorio, ≥ 32 caracteres (`openssl rand -hex 32`). Debe mantenerse entre reinicios          |
| `BETTER_AUTH_URL`    | URL pública de la API, la que usa el navegador (origen de confianza para CSRF)                |

Opcional: `RUWAQMAQUI_APP_PORT`, el puerto del host (por defecto 3000). Dentro del contenedor la API escucha siempre en 3000.

Salen del shell o de un archivo fuera de Git (`docker compose --env-file /ruta/fuera/del/repo …`). Ojo: Compose lee automáticamente un `.env` de la raíz del repositorio. Su `DATABASE_URL` de desarrollo apunta a `127.0.0.1` y, dentro del contenedor, la API no arrancaría.

## Probar la imagen en local con una base desechable

Se combinan los dos archivos en un proyecto propio. Así, la API llega a la base por el nombre del servicio (`postgres`).

```bash
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"        # local y desechable
export BETTER_AUTH_SECRET="$(openssl rand -hex 32)" BETTER_AUTH_URL="http://127.0.0.1:3000"
export DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@postgres:5432/ruwaqmaqui_dev"
DC="docker compose -p ruwaqmaqui-image -f compose.dev.yml -f docker-compose.yml"

$DC up -d --wait postgres
DATABASE_URL="postgres://ruwaqmaqui:$POSTGRES_PASSWORD@127.0.0.1:55432/ruwaqmaqui_dev" bun run db:migrate
$DC up -d --build --wait app       # espera a que /health responda 200
curl -i http://127.0.0.1:3000/health
$DC logs app                       # JSON, sin secretos
$DC down -v                        # borra contenedores y el volumen de la base
```

- **Migraciones:** la imagen no las aplica. Se ejecutan antes con `bun run db:migrate`, igual que en CI y en `RUNBOOKS/deploy-staging.md` (paso 4).
- **Persistencia:** la API no guarda estado. Los datos viven en PostgreSQL: en local, en el volumen `pgdata` de `compose.dev.yml`, que sobrevive a `down` y solo se borra con `down -v`.
- **Orden de arranque:** `docker-compose.yml` no declara `depends_on` porque en un entorno real la base es externa. Si la API arranca antes que la base, registra `No se pudo iniciar: PostgreSQL no disponible`, sale con código 1 y `restart: unless-stopped` la vuelve a arrancar. Para evitarlo en local, levanta primero `postgres` con `--wait`, como arriba.
- **Base caída:** `/health` responde 503 y el contenedor pasa a `unhealthy` sin reiniciarse. Cuando la base vuelve, pasa a `healthy` (T23/T24).

## Referencias

- `Dockerfile`, `docker-compose.yml`, `compose.dev.yml`
- `RUNBOOKS/local-development.md`, `RUNBOOKS/migrations.md`, `RUNBOOKS/deploy-staging.md`
- Preparación de T25: `docs/development/sessions/2026-12-16-session-033.md`
