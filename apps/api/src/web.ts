// Web compilada servida por apps/api en producción (NODE_ENV=production).
//
// - Archivos de `root` (index.html y assets) con serveStatic.
// - Fallback de SPA: un GET a una ruta del cliente (/crafts, /login…) que no es un archivo recibe index.html y
//   el router de la web decide qué mostrar. Sin él, entrar directamente en una ruta o recargarla daba 404.
// - Nunca para la API (/api/*), /health ni rutas con extensión (/assets/x.js): un asset inexistente sigue
//   respondiendo 404 en lugar de un HTML que el navegador interpretaría mal.
import type { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { HEALTH_PATH } from "./health";

const FILE_EXTENSION = /\.[a-z0-9]+$/i;

export function isClientRoute(path: string): boolean {
  return (
    path !== "/api" &&
    !path.startsWith("/api/") &&
    path !== HEALTH_PATH &&
    !FILE_EXTENSION.test(path)
  );
}

export function mountWeb(app: Hono, root: string): void {
  app.use("/*", serveStatic({ root }));
  app.get("/*", (c, next) =>
    isClientRoute(c.req.path) ? serveStatic({ root, path: "index.html" })(c, next) : next(),
  );
}
