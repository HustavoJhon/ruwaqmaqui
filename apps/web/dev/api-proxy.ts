// Proxy de /api del servidor de desarrollo de Vite hacia apps/api.
//
// Better Auth rechaza un POST cuyo Origin no es BETTER_AUTH_URL (CSRF, RUNBOOKS/authentication.md). En
// desarrollo la web se sirve desde Vite (http://localhost:5173) y el navegador envía ese Origin, así que
// registrarse o iniciar sesión desde la web daba 403 INVALID_ORIGIN. El proxy reescribe el Origin solo si es
// el del propio servidor de Vite: una página de otro origen sigue llegando con su Origin y sigue rechazada.
// Solo afecta a `vite dev`; en producción la API sirve la web desde su mismo origen.
import type { ProxyOptions } from "vite";

export function isDevServerOrigin(origin: string | undefined, devPort: number): boolean {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    return (
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      url.port === String(devPort) &&
      url.origin === origin
    );
  } catch {
    return false;
  }
}

export function createApiProxy(options: { target: string; devPort: number }): ProxyOptions {
  const apiOrigin = new URL(options.target).origin;
  return {
    target: options.target,
    configure: (proxy) => {
      proxy.on("proxyReq", (proxyReq, req) => {
        if (isDevServerOrigin(req.headers.origin, options.devPort)) {
          proxyReq.setHeader("origin", apiOrigin);
        }
      });
    },
  };
}
