// T23: GET /health. Unitarias con una comprobación inyectada y, con TEST_DATABASE_URL, contra
// PostgreSQL real. La base inaccesible con el cliente real de @ruwaqmaqui/db se prueba en main.test.ts.
import { afterAll, describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";
import {
  createHealthHandler,
  HEALTH_FAILURE_MESSAGE,
  HEALTH_PATH,
  HEALTHY_BODY,
  UNHEALTHY_BODY,
  type HealthOptions,
} from "./health";
import { createLogger, type LogRecord } from "./logger";

const SENSITIVE = "pg-clave-sensible-3c9e";

function setup(checkDatabase: HealthOptions["checkDatabase"], timeoutMs?: number) {
  const lines: string[] = [];
  const logger = createLogger((_, line) => lines.push(line));
  const app = new Hono();
  app.get(HEALTH_PATH, createHealthHandler({ checkDatabase, logger, timeoutMs }));
  const get = () => app.fetch(new Request(`http://x${HEALTH_PATH}`));
  const head = () => app.fetch(new Request(`http://x${HEALTH_PATH}`, { method: "HEAD" }));
  const records = () => lines.map((l) => JSON.parse(l) as LogRecord);
  return { get, head, lines, records };
}

describe("GET /health", () => {
  test("base disponible: 200, cuerpo estable y sin caché", async () => {
    const { get, lines } = setup(async () => {});
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok", checks: { database: "ok" } });
    expect(lines).toHaveLength(0);
  });

  test("base no disponible: 503 con el estado explícito, nunca 200", async () => {
    const { get } = setup(async () => {
      throw new Error("ECONNREFUSED");
    });
    const res = await get();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "error", checks: { database: "unavailable" } });
  });

  test("un fallo síncrono de la comprobación también da 503", async () => {
    const { get } = setup(() => {
      throw new Error("fallo síncrono");
    });
    expect((await get()).status).toBe(503);
  });

  test("la respuesta no incluye detalles del error ni datos de conexión", async () => {
    const { get } = setup(async () => {
      throw new Error(
        `No se pudo conectar a PostgreSQL (db.interna:5432/prod): postgres://u:${SENSITIVE}@db.interna`,
      );
    });
    const body = await (await get()).text();
    expect(JSON.parse(body)).toEqual(UNHEALTHY_BODY);
    for (const value of [SENSITIVE, "db.interna", "postgres://", "5432", "ECONN", "select"]) {
      expect(body).not.toContain(value);
    }
  });

  test("el fallo se registra con el logger (warn, error y petición), sin credenciales", async () => {
    const { get, records, lines } = setup(async () => {
      throw new Error(`conexión rechazada postgres://u:${SENSITIVE}@h/db`);
    });
    await get();
    const [record] = records();
    expect(record).toMatchObject({
      level: "warn",
      msg: HEALTH_FAILURE_MESSAGE,
      err: { type: "Error" },
      req: { method: "GET", path: HEALTH_PATH },
    });
    expect(lines.join("")).not.toContain(SENSITIVE);
  });

  test("una base que no responde da 503 al agotar el tiempo, no una petición colgada", async () => {
    const { get, records } = setup(() => new Promise(() => {}), 50);
    const started = performance.now();
    const res = await get();
    expect(res.status).toBe(503);
    expect(performance.now() - started).toBeLessThan(1_000);
    expect(records()[0]!.err).toMatchObject({ type: "HealthTimeoutError" });
  });

  test("recuperación: vuelve a 200 en cuanto la comprobación vuelve a pasar", async () => {
    let up = true;
    const { get } = setup(async () => {
      if (!up) throw new Error("caída");
    });
    expect((await get()).status).toBe(200);
    up = false;
    expect((await get()).status).toBe(503);
    up = true;
    expect((await get()).status).toBe(200);
  });

  test("HEAD /health responde el mismo estado sin cuerpo", async () => {
    const { head } = setup(async () => {});
    const res = await head();
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
  });

  test("los cuerpos documentados no cambian", () => {
    expect(JSON.stringify(HEALTHY_BODY)).toBe('{"status":"ok","checks":{"database":"ok"}}');
    expect(JSON.stringify(UNHEALTHY_BODY)).toBe(
      '{"status":"error","checks":{"database":"unavailable"}}',
    );
  });
});

const url = testDatabaseUrl();

describe.skipIf(!url)("GET /health contra PostgreSQL real", () => {
  const sql = url ? createTestSql() : undefined;

  afterAll(async () => {
    await sql?.end({ timeout: 5 });
  });

  test("con select 1 real: 200", async () => {
    const { get } = setup(() => sql!`select 1`);
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(HEALTHY_BODY);
  });
});
