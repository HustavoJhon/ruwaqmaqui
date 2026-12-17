# Imagen de producción de apps/api (Hono sobre Bun). Con NODE_ENV=production la API sirve además la web
# compilada (apps/web/dist/client). Bun ejecuta TypeScript directamente: la API no tiene paso de build.
#
# - Bun fijado a la versión de `packageManager` (package.json), la misma que CI.
# - El build corre lint y `bun run build` (Turborepo → vite build de apps/web) antes de empaquetar.
# - El runner lleva solo dependencias de producción, el código fuente y la web compilada.
# - Sin credenciales: DATABASE_URL, BETTER_AUTH_SECRET y BETTER_AUTH_URL llegan por el entorno al arrancar.
FROM oven/bun:1.3.14 AS base
WORKDIR /app

# Instalación completa de los workspaces. Necesita todos los package.json, bun.lock y patches/
# (patchedDependencies); .dockerignore excluye node_modules, dist, .env y lo que no se empaqueta.
FROM base AS source
COPY . .

FROM source AS build
RUN bun install --frozen-lockfile
RUN bun run lint && bun run build

FROM source AS prod-deps
# --ignore-scripts: el único script de instalación es `prepare` (husky, hooks de Git), que no aplica aquí.
RUN bun install --frozen-lockfile --production --ignore-scripts

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=prod-deps /app ./
COPY --from=build /app/apps/web/dist/client ./apps/web/dist/client

EXPOSE 3000

# Mismo punto de entrada que `bun run start`, sin shell intermedio: Bun es el PID 1 y recibe SIGTERM,
# que cierra el pool de PostgreSQL antes de salir (apps/api/src/main.ts).
CMD ["bun", "apps/api/src/main.ts"]
