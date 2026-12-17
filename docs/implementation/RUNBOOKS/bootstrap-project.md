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

3. Copiar el archivo de variables de entorno de ejemplo y completarlo.
   ```bash
   cp .env.example .env
   # editar .env: DATABASE_URL, PORT, NODE_ENV
   ```

4. Levantar PostgreSQL local y desechable (`compose.dev.yml`; `docker-compose.yml` no tiene base de datos, ver `RUNBOOKS/docker.md`).
   ```bash
   export POSTGRES_PASSWORD="$(openssl rand -hex 16)"
   docker compose -f compose.dev.yml up -d --wait
   ```

5. Aplicar las migraciones.
   ```bash
   bun run db:push
   ```

6. Arrancar el entorno de desarrollo completo.
   ```bash
   bun run dev
   ```

7. Verificar que todo está en orden.
   ```bash
   curl http://localhost:3000/health
   # debe responder 200 con la base de datos reportada como disponible
   ```

## Si algo falla

Ver `RUNBOOKS/troubleshooting.md` antes de reportar un bloqueo — los problemas más comunes de este flujo ya están documentados ahí.

## Referencias
- `docs/execution/09-task-specifications/T01-confirmar-linea-base.md` a `T18-gate-drizzle-postgres.md`
- `RUNBOOKS/local-development.md`, `RUNBOOKS/database.md`
