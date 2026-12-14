// T22: errores no controlados en las peticiones. Se registran con el logger estructurado (tipo,
// mensaje, stack y, si existe, método y ruta de la petición) y el cliente solo recibe un 500
// genérico, sin detalles internos. La ruta no incluye la query, que puede llevar tokens.
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AuthLogSink } from "@ruwaqmaqui/auth";
import { logger as defaultLogger, type Logger } from "./logger";

export const INTERNAL_ERROR_BODY = { error: "Internal Server Error" } as const;
export const HTTP_ERROR_MESSAGE = "Error no controlado en una petición";
export const SERVER_ERROR_MESSAGE = "Error no controlado fuera de la aplicación Hono";

const internalError = () => Response.json(INTERNAL_ERROR_BODY, { status: 500 });

/** Para `app.onError`. Las `HTTPException` son respuestas deliberadas: se devuelven tal cual. */
export function createErrorHandler(log: Logger = defaultLogger) {
  return (err: Error, c: Context): Response => {
    if (err instanceof HTTPException) return err.getResponse();
    log.error(HTTP_ERROR_MESSAGE, { err, req: { method: c.req.method, path: c.req.path } });
    return internalError();
  };
}

/**
 * Para la opción `error` de `Bun.serve`: Hono vuelve a lanzar lo que no es un `Error` (p. ej.
 * `throw "texto"`) y Bun lo recibe aquí, sin la petición asociada.
 */
export function createServerErrorHandler(log: Logger = defaultLogger) {
  return (err: unknown): Response => {
    log.error(SERVER_ERROR_MESSAGE, { err });
    return internalError();
  };
}

/**
 * T24: destino de los registros internos de Better Auth (`setAuthLogSink`). Llegan como JSON con el
 * logger de apps/api; el mensaje ya viene saneado por @ruwaqmaqui/auth y de los argumentos solo se
 * conserva el primer `Error`, que el logger serializa sin consulta SQL ni parámetros.
 */
export function createAuthLogSink(log: Logger = defaultLogger): AuthLogSink {
  return (level, message, args) => {
    const err = args.find((arg) => arg instanceof Error);
    log[level](`Better Auth: ${message}`, err === undefined ? undefined : { err });
  };
}
