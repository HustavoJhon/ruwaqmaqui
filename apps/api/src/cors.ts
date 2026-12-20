// CORS de /api/* (US-02.2.1). Sustituye al `cors()` sin opciones, que con el patrón "/api/**" no llegaba a
// ejecutarse y que, con el patrón corregido, habría respondido `Access-Control-Allow-Origin: *`.
//
// - Sin cabecera Origin (navegación o GET del mismo origen, curl, servidor a servidor): pasa sin CORS.
// - Origin de la lista (resolveAllowedOrigins de @ruwaqmaqui/config): CORS con ese origen exacto, con
//   credenciales (la cookie de sesión), y preflight con los métodos y cabeceras que usa la web.
// - Cualquier otro Origin, también "null": 403 antes de llegar a ningún handler, ni a Better Auth. Un
//   navegador nunca permite falsificar Origin, así que esto corta las peticiones de webs ajenas.
//
// La lista nunca contiene comodines: la valida el esquema de entorno.
import type { MiddlewareHandler } from "hono";
import { cors } from "hono/cors";

export const ORIGIN_NOT_ALLOWED_BODY = { error: "origin_not_allowed" } as const;
export const CORS_MAX_AGE_SECONDS = 600;

export function createCorsMiddleware(allowedOrigins: readonly string[]): MiddlewareHandler {
  const allowed = new Set(allowedOrigins);
  const withCors = cors({
    origin: (origin) => (allowed.has(origin) ? origin : null),
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    maxAge: CORS_MAX_AGE_SECONDS,
  });

  return async (c, next) => {
    // La respuesta depende del Origin: las cachés no deben servir la de un origen a otro.
    c.header("Vary", "Origin", { append: true });
    const origin = c.req.header("origin");
    if (origin === undefined) return next();
    if (!allowed.has(origin)) return c.json(ORIGIN_NOT_ALLOWED_BODY, 403);
    return withCors(c, next);
  };
}
