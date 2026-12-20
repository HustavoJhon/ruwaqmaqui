// Primer import: registra en JSON los errores fatales, incluido un error de configuración de ./env.
import { STARTUP_MESSAGE } from "./runtime";
// Después, la configuración validada, antes de cargar el resto (ver ./env.ts).
import { env } from "./env";
import { Hono } from "hono";
import { createArtisanIdentityModule } from "@ruwaqmaqui/artisan-identity";
import { auth, setAuthLogSink } from "@ruwaqmaqui/auth";
import { resolveAllowedOrigins } from "@ruwaqmaqui/config";
import { createCraftTaxonomyModule } from "@ruwaqmaqui/craft-taxonomy";
import { checkDatabaseConnection, closeDatabase, db } from "@ruwaqmaqui/db";
import { createCorsMiddleware } from "./cors";
import { createSessionAccountResolver } from "./session";
import { createAuthLogSink, createErrorHandler, createServerErrorHandler } from "./errors";
import { createHealthHandler, HEALTH_PATH } from "./health";
import { logger } from "./logger";
import { mountWeb } from "./web";

// T24: Better Auth registra con el logger JSON, sin SQL ni parámetros (tokens, emails).
setAuthLogSink(createAuthLogSink());

export const app = new Hono();

// T22: errores no controlados → registro estructurado y 500 genérico (ver ./errors.ts).
app.onError(createErrorHandler());

// T23: salud con una consulta real a PostgreSQL, sin autenticación. Fuera de /api (ADR-0006): no
// pasa por CORS ni por Better Auth, y se registra antes de los estáticos de producción.
app.get(HEALTH_PATH, createHealthHandler({ checkDatabase: checkDatabaseConnection }));

// US-02.2.1: CORS solo para los orígenes de confianza (los mismos que Better Auth); cualquier otro Origin
// recibe 403. "/api/*" (no "/api/**", que Hono no aplicaba).
app.use("/api/*", createCorsMiddleware(resolveAllowedOrigins(env)));

// Los errores no controlados de Better Auth llegan a app.onError (onAPIError.throw, T24).
app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// EPIC-04: vocabulario de oficios, técnicas, materiales y regiones, lectura pública (modules/craft-taxonomy).
const craftTaxonomy = createCraftTaxonomyModule({ db });
app.route("/api/craft-taxonomy", craftTaxonomy.router);

// EPIC-03: perfiles de artesano (modules/artisan-identity). Lee la taxonomía por sus queries públicas y la
// cuenta de la sesión de Better Auth; el módulo no importa ninguno de los dos.
app.route(
  "/api/artisan-profiles",
  createArtisanIdentityModule({
    db,
    taxonomy: craftTaxonomy.queries,
    resolveAccount: createSessionAccountResolver((headers) => auth.api.getSession({ headers })),
  }).router,
);

if (env.NODE_ENV === "production") {
  mountWeb(app, "apps/web/dist/client");
}

const port = env.PORT;

// Solo al ejecutarse como proceso (bun src/main.ts), no al importarse desde las pruebas:
// sin conexión a PostgreSQL el servidor no arranca, y al recibir una señal se cierra el pool.
if (import.meta.main) {
  try {
    await checkDatabaseConnection();
  } catch (err) {
    logger.fatal("No se pudo iniciar: PostgreSQL no disponible", { err });
    process.exit(1);
  }
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void closeDatabase().finally(() => process.exit(0));
    });
  }
  // Arranque explícito (T22): el servidor automático de Bun para un `export default { fetch }`
  // imprime una línea de texto plano. El registro se emite cuando el puerto ya está abierto.
  const server = Bun.serve({ port, fetch: app.fetch, error: createServerErrorHandler() });
  logger.info(STARTUP_MESSAGE, { port: server.port ?? port, url: server.url.href });
}
