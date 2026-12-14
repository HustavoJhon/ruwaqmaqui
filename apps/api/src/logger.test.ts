import { afterEach, describe, expect, test } from "bun:test";
import {
  createLogger,
  QUERY_ERROR_MESSAGE,
  redact,
  serializeError,
  type LogRecord,
} from "./logger";

const SECRET = "secreto-de-prueba-9f3c1d7a2b";
const DB_PASSWORD = "clave-db-4e8a0c6b";
const DATABASE_URL = `postgres://ruwaqmaqui:${DB_PASSWORD}@127.0.0.1:5432/ruwaqmaqui_test`;

const savedEnv = { ...process.env };
afterEach(() => {
  for (const key of ["DATABASE_URL", "TEST_DATABASE_URL", "BETTER_AUTH_SECRET"]) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

function capture() {
  const lines: { fd: number; line: string }[] = [];
  const logger = createLogger((fd, line) => lines.push({ fd, line }));
  const records = () => lines.map(({ line }) => JSON.parse(line) as LogRecord);
  return { logger, lines, records };
}

describe("formato", () => {
  test("cada registro es una línea JSON válida con nivel, momento y mensaje", () => {
    const { logger, lines, records } = capture();
    logger.info("servidor iniciado", { port: 3000 });
    expect(lines).toHaveLength(1);
    expect(lines[0]!.line.endsWith("\n")).toBe(true);
    expect(lines[0]!.line.trimEnd()).not.toContain("\n");
    const [record] = records();
    expect(record).toEqual({
      level: "info",
      time: expect.any(String),
      msg: "servidor iniciado",
      port: 3000,
    });
    expect(new Date(record!.time).toISOString()).toBe(record!.time);
  });

  test("los campos fijos van primero y no se pueden sobrescribir desde el contexto", () => {
    const { logger, lines } = capture();
    logger.warn("aviso", { level: "info", msg: "otro", time: "ayer" } as never);
    const record = JSON.parse(lines[0]!.line);
    expect(Object.keys(record).slice(0, 3)).toEqual(["level", "time", "msg"]);
    expect(record).toMatchObject({ level: "warn", msg: "aviso" });
    expect(record.time).not.toBe("ayer");
  });

  test("info y warn van a stdout; error y fatal, a stderr", () => {
    const { logger, lines } = capture();
    logger.debug("d");
    logger.info("i");
    logger.warn("w");
    logger.error("e");
    logger.fatal("f");
    expect(lines.map((l) => l.fd)).toEqual([1, 1, 1, 2, 2]);
  });

  test("solo se registran valores primitivos: los objetos del contexto se omiten", () => {
    const { logger, records } = capture();
    logger.info("contexto", {
      ok: true,
      n: 1,
      texto: "a",
      nulo: null,
      objeto: { headers: { cookie: "c" } } as never,
    });
    expect(records()[0]).toMatchObject({
      ok: true,
      n: 1,
      texto: "a",
      nulo: null,
      objeto: "[omitido]",
    });
  });

  test("un fallo al escribir no lanza", () => {
    const logger = createLogger(() => {
      throw new Error("EPIPE");
    });
    expect(() => logger.error("sin salida")).not.toThrow();
  });
});

describe("errores", () => {
  test("se serializan con tipo, mensaje, stack, código y causa", () => {
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:1"), {
      code: "ECONNREFUSED",
    });
    const err = new TypeError("algo falló", { cause });
    const serialized = serializeError(err);
    expect(serialized).toMatchObject({
      type: "TypeError",
      message: "algo falló",
      cause: { type: "Error", message: "connect ECONNREFUSED 127.0.0.1:1", code: "ECONNREFUSED" },
    });
    expect(serialized.stack).toContain("algo falló");
    expect(serialized.stack).toContain("logger.test.ts");
  });

  test("un valor que no es Error se registra sin serializar el objeto", () => {
    expect(serializeError("texto")).toEqual({ type: "string", message: "texto" });
    expect(serializeError({ password: "x" })).toEqual({
      type: "object",
      message: "[valor lanzado que no es un Error]",
    });
  });

  test("un error de consulta no expone el SQL ni sus parámetros, pero sí tipo, código y causa", () => {
    // Misma forma que DrizzleQueryError de drizzle-orm 0.45: mensaje con la consulta y los parámetros.
    const query = 'select "token" from "sessions" where "sessions"."token" = $1';
    const params = ["tokenSesionSecreto123", "persona@example.test"];
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5432"), {
      code: "ECONNREFUSED",
    });
    const err = Object.assign(new Error(`Failed query: ${query}\nparams: ${params}`, { cause }), {
      query,
      params,
    });
    const { logger, lines } = capture();
    logger.error("fallo", { err });
    const out = lines.map((l) => l.line).join("");
    for (const value of [...params, "sessions", "select"]) expect(out).not.toContain(value);
    const serialized = JSON.parse(out).err;
    expect(serialized).toEqual({
      type: "Error",
      message: QUERY_ERROR_MESSAGE,
      cause: {
        type: "Error",
        message: "connect ECONNREFUSED 127.0.0.1:5432",
        code: "ECONNREFUSED",
        stack: expect.any(String),
      },
    });
  });

  test("también con la forma de postgres.js (`parameters`)", () => {
    const err = Object.assign(new Error("fallo con persona@example.test"), {
      parameters: ["persona@example.test"],
    });
    expect(serializeError(err)).toEqual({ type: "Error", message: QUERY_ERROR_MESSAGE });
  });

  test("las causas circulares no cuelgan la serialización", () => {
    const err = new Error("a") as Error & { cause?: unknown };
    err.cause = err;
    const serialized = serializeError(err);
    expect(serialized.cause?.cause?.cause?.message).toBe("a");
    expect(serialized.cause?.cause?.cause?.cause).toBeUndefined();
  });

  test("el registro de error incluye err y el contexto HTTP permitido", () => {
    const { logger, records } = capture();
    logger.error("error no controlado", {
      err: new Error("boom"),
      req: { method: "POST", path: "/api/auth/sign-in/email" },
    });
    const [record] = records();
    expect(record).toMatchObject({
      level: "error",
      msg: "error no controlado",
      err: { type: "Error", message: "boom" },
      req: { method: "POST", path: "/api/auth/sign-in/email" },
    });
  });

  test("del contexto HTTP solo se conservan método y ruta", () => {
    const { logger, records } = capture();
    logger.error("x", {
      req: {
        method: "GET",
        path: "/a",
        headers: { authorization: "Bearer t" },
        cookie: "s=1",
      } as never,
    });
    expect(records()[0]!.req).toEqual({ method: "GET", path: "/a" });
  });
});

describe("secretos", () => {
  test("ningún valor de DATABASE_URL, TEST_DATABASE_URL ni BETTER_AUTH_SECRET llega a la salida", () => {
    process.env.DATABASE_URL = DATABASE_URL;
    process.env.TEST_DATABASE_URL = DATABASE_URL.replace("ruwaqmaqui_test", "otra");
    process.env.BETTER_AUTH_SECRET = SECRET;
    const { logger, lines } = capture();
    const err = new Error(`fallo con ${DATABASE_URL} y ${SECRET}`, {
      cause: new Error(`causa ${DB_PASSWORD} ${encodeURIComponent(DB_PASSWORD)}`),
    });
    logger.error(`mensaje ${SECRET}`, {
      err,
      detalle: `url ${process.env.TEST_DATABASE_URL}`,
      req: { method: "GET", path: `/x/${SECRET}` },
    });
    const out = lines.map((l) => l.line).join("");
    expect(out).not.toContain(SECRET);
    expect(out).not.toContain(DB_PASSWORD);
    expect(out).not.toContain("ruwaqmaqui:clave");
    expect(out).toContain("[REDACTED]");
    expect(() => JSON.parse(out)).not.toThrow();
  });

  test("las credenciales de cualquier URL se ocultan aunque no estén en el entorno", () => {
    expect(redact("postgres://u:p4ss@h:5432/db y https://a:b@x.example/y", [])).toBe(
      "postgres://***@h:5432/db y https://***@x.example/y",
    );
  });

  test("los campos con nombre sensible se ocultan aunque su valor sea desconocido", () => {
    const { logger, records } = capture();
    logger.info("x", {
      password: "p",
      newPassword: "p",
      secret: "s",
      token: "t",
      sessionToken: "t",
      cookie: "c",
      authorization: "a",
      apiKey: "k",
      api_key: "k",
      databaseUrl: "d",
      DATABASE_URL: "d",
      credential: "c",
      visible: "v",
    });
    const record = records()[0]!;
    for (const key of Object.keys(record)) {
      if (["level", "time", "msg", "visible"].includes(key)) continue;
      expect(record[key]).toBe("[REDACTED]");
    }
    expect(record.visible).toBe("v");
  });

  test("las cabeceras y cookies de una petición nunca se registran", () => {
    const { logger, lines } = capture();
    logger.error("x", {
      req: { method: "GET", path: "/", cookie: "better-auth.session_token=abc" } as never,
    });
    expect(lines[0]!.line).not.toContain("session_token");
  });
});
