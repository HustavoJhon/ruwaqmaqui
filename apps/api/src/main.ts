// Debe ser el primer import: valida la configuración antes de cargar el resto (ver ./env.ts).
import { env } from "./env";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { auth } from "@ruwaqmaqui/auth";
import { checkDatabaseConnection, closeDatabase } from "@ruwaqmaqui/db";

const app = new Hono();

app.use("/api/**", cors());

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

if (env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "apps/web/dist/client" }));
}

const port = env.PORT;

// Solo al ejecutarse como proceso (bun src/main.ts), no al importarse desde las pruebas:
// sin conexión a PostgreSQL el servidor no arranca, y al recibir una señal se cierra el pool.
if (import.meta.main) {
  await checkDatabaseConnection();
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void closeDatabase().finally(() => process.exit(0));
    });
  }
}

// eslint-disable-next-line no-console
console.log(`Server running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
