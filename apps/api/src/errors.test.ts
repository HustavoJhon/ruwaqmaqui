import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import {
  createAuthLogSink,
  createErrorHandler,
  createServerErrorHandler,
  HTTP_ERROR_MESSAGE,
  INTERNAL_ERROR_BODY,
  SERVER_ERROR_MESSAGE,
} from "./errors";
import { createLogger, type LogRecord } from "./logger";

const SECRET = "valor-interno-7d1e9b";

function setup() {
  const lines: string[] = [];
  const logger = createLogger((_, line) => lines.push(line));
  const app = new Hono();
  app.onError(createErrorHandler(logger));
  app.post("/api/boom", () => {
    throw new TypeError(`fallo interno ${SECRET}`);
  });
  app.get("/api/async", async () => {
    await Promise.resolve();
    throw new Error("fallo asíncrono");
  });
  app.get("/api/denied", () => {
    throw new HTTPException(401, { message: "no autorizado" });
  });
  const records = () => lines.map((l) => JSON.parse(l) as LogRecord);
  return { app, lines, records, logger };
}

describe("app.onError", () => {
  test("responde un 500 genérico, sin mensaje ni stack del error", async () => {
    const { app } = setup();
    const res = await app.fetch(new Request("http://x/api/boom", { method: "POST" }));
    expect(res.status).toBe(500);
    const body = await res.text();
    expect(JSON.parse(body)).toEqual(INTERNAL_ERROR_BODY);
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("TypeError");
    expect(body).not.toContain("errors.test.ts");
  });

  test("registra tipo, mensaje, stack, momento, método y ruta", async () => {
    const { app, records } = setup();
    await app.fetch(new Request("http://x/api/boom?token=abc", { method: "POST" }));
    const [record] = records();
    // Antes de toMatchObject: en Bun 1.3.14 sustituye en el objeto los valores que emparejó con
    // expect.any(...).
    expect(record!.err!.stack).toContain("errors.test.ts");
    expect(new Date(record!.time).toISOString()).toBe(record!.time);
    expect(record).toMatchObject({
      level: "error",
      msg: HTTP_ERROR_MESSAGE,
      req: { method: "POST", path: "/api/boom" },
      err: { type: "TypeError", message: `fallo interno ${SECRET}` },
    });
  });

  test("también los errores de handlers asíncronos", async () => {
    const { app, records } = setup();
    const res = await app.fetch(new Request("http://x/api/async"));
    expect(res.status).toBe(500);
    expect(records()[0]).toMatchObject({
      msg: HTTP_ERROR_MESSAGE,
      req: { method: "GET", path: "/api/async" },
      err: { message: "fallo asíncrono" },
    });
  });

  test("no registra query, cabeceras, cookies ni cuerpo de la petición", async () => {
    const { app, lines } = setup();
    await app.fetch(
      new Request("http://x/api/boom?token=t0k3n-query", {
        method: "POST",
        headers: {
          authorization: "Bearer t0k3n-cabecera",
          cookie: "better-auth.session_token=t0k3n-cookie",
          "content-type": "application/json",
        },
        body: JSON.stringify({ password: "t0k3n-cuerpo" }),
      }),
    );
    const out = lines.join("");
    for (const value of ["t0k3n-query", "t0k3n-cabecera", "t0k3n-cookie", "t0k3n-cuerpo"]) {
      expect(out).not.toContain(value);
    }
  });

  test("una HTTPException se devuelve tal cual y no se registra como error", async () => {
    const { app, lines } = setup();
    const res = await app.fetch(new Request("http://x/api/denied"));
    expect(res.status).toBe(401);
    expect(lines).toHaveLength(0);
  });
});

describe("error de Bun.serve (lo que Hono no captura)", () => {
  test("un valor que no es Error: 500 genérico y registro sin la petición", async () => {
    const lines: string[] = [];
    const handler = createServerErrorHandler(createLogger((_, line) => lines.push(line)));
    const res = handler("texto lanzado");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(INTERNAL_ERROR_BODY);
    expect(JSON.parse(lines[0]!)).toMatchObject({
      level: "error",
      msg: SERVER_ERROR_MESSAGE,
      err: { type: "string", message: "texto lanzado" },
    });
  });

  test("un servidor real con ese handler responde 500 genérico ante un throw que no es Error", async () => {
    const lines: string[] = [];
    const app = new Hono();
    app.get("/", () => {
      throw "no es un Error";
    });
    const server = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch: app.fetch,
      error: createServerErrorHandler(createLogger((_, line) => lines.push(line))),
    });
    try {
      const res = await fetch(server.url);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual(INTERNAL_ERROR_BODY);
      expect(JSON.parse(lines[0]!).err).toEqual({ type: "string", message: "no es un Error" });
    } finally {
      await server.stop(true);
    }
  });
});

describe("registros de Better Auth (T24)", () => {
  test("llegan como JSON, con el nivel original y el Error sin consulta ni parámetros", () => {
    const lines: string[] = [];
    const sink = createAuthLogSink(createLogger((_, line) => lines.push(line)));
    const query = 'select "token" from "sessions" where "sessions"."token" = $1';
    const err = Object.assign(new Error(`Failed query: ${query}\nparams: ${SECRET}`), {
      query,
      params: [SECRET],
      cause: Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }),
    });
    sink("error", "INTERNAL_SERVER_ERROR", [err]);
    sink("warn", "Invalid password", []);
    const records = lines.map((l) => JSON.parse(l) as LogRecord);
    expect(records.map((r) => [r.level, r.msg])).toEqual([
      ["error", "Better Auth: INTERNAL_SERVER_ERROR"],
      ["warn", "Better Auth: Invalid password"],
    ]);
    expect(records[0]?.err).toMatchObject({ cause: { code: "ECONNREFUSED" } });
    expect(records[1]?.err).toBeUndefined();
    const out = lines.join("");
    expect(out).not.toContain(SECRET);
    expect(out).not.toContain("sessions");
  });
});
