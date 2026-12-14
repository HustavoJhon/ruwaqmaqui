// T23: GET /health. Comprueba la dependencia crítica de apps/api (PostgreSQL) con una consulta real
// y mínima (`select 1`, vía checkDatabaseConnection de @ruwaqmaqui/db), no solo que el proceso vive.
//
// Respuesta estable y pequeña, sin autenticación ni caché:
//   200 {"status":"ok","checks":{"database":"ok"}}
//   503 {"status":"error","checks":{"database":"unavailable"}}
// Nunca incluye host, usuario, URL, consulta ni mensaje de error: el detalle va solo al logger.
// Si la base no responde en HEALTH_TIMEOUT_MS, responde 503 en lugar de dejar la petición colgada.
import type { Context } from "hono";
import { logger as defaultLogger, type Logger } from "./logger";

export const HEALTH_PATH = "/health";
export const HEALTH_TIMEOUT_MS = 2_000;
export const HEALTH_FAILURE_MESSAGE = "Health check: PostgreSQL no disponible";

export const HEALTHY_BODY = { status: "ok", checks: { database: "ok" } } as const;
export const UNHEALTHY_BODY = { status: "error", checks: { database: "unavailable" } } as const;

export interface HealthOptions {
  /** Consulta real a la base: debe rechazar si no está disponible. */
  checkDatabase: () => Promise<unknown>;
  logger?: Logger;
  timeoutMs?: number;
}

class HealthTimeoutError extends Error {
  override name = "HealthTimeoutError";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new HealthTimeoutError(`sin respuesta en ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createHealthHandler({
  checkDatabase,
  logger = defaultLogger,
  timeoutMs = HEALTH_TIMEOUT_MS,
}: HealthOptions) {
  return async (c: Context): Promise<Response> => {
    c.header("Cache-Control", "no-store");
    try {
      await withTimeout(Promise.resolve().then(checkDatabase), timeoutMs);
      return c.json(HEALTHY_BODY, 200);
    } catch (err) {
      logger.warn(HEALTH_FAILURE_MESSAGE, { err, req: { method: c.req.method, path: c.req.path } });
      return c.json(UNHEALTHY_BODY, 503);
    }
  };
}
