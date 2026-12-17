# Runbook · Bootstrap del proyecto

Levantar el proyecto completo desde cero en una máquina nueva. Versión operativa y directa — el razonamiento detrás de cada paso está en `docs/execution/09-task-specifications/T01`–`T07` y `T11`–`T18`; este runbook asume ese trabajo ya hecho y solo da los pasos a seguir.

## Prerrequisitos

- Bun instalado.
- Docker (para PostgreSQL local).
- Acceso al repositorio.

## Pasos

1. Clonar el repositorio.

   ```bash
   git clone <url-del-repositorio>
   cd ruwaqmaqui
   ```

2. Instalar dependencias (resuelve todos los workspaces de una vez).

   ```bash
   bun install
   ```

3. Levantar PostgreSQL local y desechable (`compose.dev.yml`; `docker-compose.yml` no tiene base de datos, ver `RUNBOOKS/docker.md`). La contraseña se genera en el shell y no se guarda en ningún archivo versionado.

   ```bash
   export POSTGRES_PASSWORD="$(openssl rand -hex 16)"
   docker compose -f compose.dev.yml up -d --wait
   ```

   La base queda en `127.0.0.1:55432` (puerto configurable con `RUWAQMAQUI_PG_PORT`).

4. Crear `.env` a partir de la plantilla y completar las tres variables obligatorias. `.env` está en `.gitignore`; `.env.example` no se toca.

   ```bash
   {
     grep -vE '^(DATABASE_URL|BETTER_AUTH_SECRET)=' .env.example
     echo "DATABASE_URL=postgres://ruwaqmaqui:${POSTGRES_PASSWORD}@127.0.0.1:${RUWAQMAQUI_PG_PORT:-55432}/ruwaqmaqui_dev"
     echo "BETTER_AUTH_SECRET=$(openssl rand -hex 32)"
   } > .env
   ```

   Los valores se generan en tu máquina y no se muestran en pantalla. Resultado esperado:

   | Variable             | Obligatoria | Valor en local                                                                                       |
   | -------------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
   | `DATABASE_URL`       | Sí          | `postgres://ruwaqmaqui:<POSTGRES_PASSWORD>@127.0.0.1:55432/ruwaqmaqui_dev`                           |
   | `BETTER_AUTH_SECRET` | Sí          | La salida de `openssl rand -hex 32` (mínimo 32 caracteres; nunca el de ejemplo ni el de Better Auth) |
   | `BETTER_AUTH_URL`    | Sí          | `http://localhost:3000`                                                                              |
   | `PORT`               | No          | `3000` por defecto                                                                                   |
   | `NODE_ENV`           | No          | `development` por defecto                                                                            |

   Sin `.env`, las mismas variables pueden exportarse en el shell (ver `RUNBOOKS/local-development.md`). Si falta alguna obligatoria, `apps/api` no arranca y la nombra (`RUNBOOKS/configuration.md`).

5. Aplicar las migraciones versionadas (D6). `bun run` carga `.env`; una segunda ejecución no hace nada.

   ```bash
   bun run db:migrate
   ```

   No uses `db:push` para preparar el entorno: solo sirve para bases desechables de prueba y nunca con datos reales (`RUNBOOKS/migrations.md`).

6. Arrancar el entorno de desarrollo completo (`apps/api` en el puerto 3000 y `apps/web` en el 5173, con proxy `/api`).

   ```bash
   bun run dev
   ```

7. Verificar que todo está en orden.

   ```bash
   curl -i http://localhost:3000/health
   # 200 {"status":"ok","checks":{"database":"ok"}}
   ```

8. Al terminar, si quieres borrar la base desechable y sus datos:

   ```bash
   docker compose -f compose.dev.yml down -v
   ```

   Compose exige `POSTGRES_PASSWORD` en cada comando sobre `compose.dev.yml`, también en `down`. En un shell nuevo, exporta la misma contraseña (está en `DATABASE_URL` de tu `.env`). Para `down` sirve cualquier valor.

## Si algo falla

Ver `RUNBOOKS/troubleshooting.md` antes de reportar un bloqueo — los problemas más comunes de este flujo ya están documentados ahí.

## Referencias

- `docs/execution/09-task-specifications/T01-confirmar-linea-base.md` a `T18-gate-drizzle-postgres.md`
- `RUNBOOKS/local-development.md`, `RUNBOOKS/configuration.md`, `RUNBOOKS/migrations.md`, `RUNBOOKS/database.md`
