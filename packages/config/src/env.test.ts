// T17: validación de variables de entorno. Pruebas puras: el origen se pasa explícito, sin leer
// process.env, sin red ni base de datos.
import { describe, expect, test } from "bun:test";
import {
  BETTER_AUTH_DEFAULT_SECRET,
  EnvError,
  loadAuthEnv,
  loadDatabaseEnv,
  loadServerEnv,
  MIN_AUTH_SECRET_LENGTH,
} from "./env";

// Marca que no debe aparecer nunca en un mensaje de error.
const MARK = "MARCA-SENSIBLE-7f3a";
const SECRET = `${"s".repeat(MIN_AUTH_SECRET_LENGTH)}${MARK}`;
const valid = {
  DATABASE_URL: `postgres://user:${MARK}@127.0.0.1:5432/ruwaqmaqui`,
  BETTER_AUTH_SECRET: SECRET,
  BETTER_AUTH_URL: "http://127.0.0.1:3000",
};

function errorOf(fn: () => unknown): EnvError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(EnvError);
    return error as EnvError;
  }
  throw new Error("se esperaba un EnvError");
}

describe("DATABASE_URL", () => {
  test("ausente → falta, nombrando la variable", () => {
    const e = errorOf(() => loadDatabaseEnv({}));
    expect(e.variables).toEqual(["DATABASE_URL"]);
    expect(e.message).toContain("Falta DATABASE_URL");
  });

  test("vacía cuenta como ausente", () => {
    expect(errorOf(() => loadDatabaseEnv({ DATABASE_URL: "" })).message).toContain(
      "Falta DATABASE_URL",
    );
  });

  test.each([
    `postgres://user:${MARK}@127.0.0.1:5432/ruwaqmaqui`,
    "postgresql://user:pw@db.internal:6543/app?sslmode=require",
  ])("URL PostgreSQL válida: %p", (url) => {
    expect(loadDatabaseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  test.each([
    ["mysql://", `mysql://user:${MARK}@127.0.0.1/x`, "debe usar postgres://"],
    ["http://", `http://user:${MARK}@127.0.0.1/x`, "debe usar postgres://"],
    ["ruta de SQLite", "/data/sqlite.db", "no es una URL válida"],
    ["mal formada", `postgres//user:${MARK}@host`, "no es una URL válida"],
    ["usuario:secreto@host sin esquema", `user:${MARK}@127.0.0.1/x`, "debe usar postgres://"],
    ["sin host", `postgres:///${MARK}`, "debe indicar el host"],
  ])("rechaza %s sin repetir el valor", (_, url, expected) => {
    const e = errorOf(() => loadDatabaseEnv({ DATABASE_URL: url }));
    expect(e.variables).toEqual(["DATABASE_URL"]);
    expect(e.message).toContain(expected);
    expect(e.message).not.toContain(MARK);
  });
});

describe("BETTER_AUTH_SECRET", () => {
  const url = { BETTER_AUTH_URL: valid.BETTER_AUTH_URL };

  test("ausente → falta", () => {
    const e = errorOf(() => loadAuthEnv(url));
    expect(e.variables).toEqual(["BETTER_AUTH_SECRET"]);
    expect(e.message).toContain("Falta BETTER_AUTH_SECRET");
  });

  test(`con ${MIN_AUTH_SECRET_LENGTH - 1} caracteres → demasiado corto, sin mostrarlo`, () => {
    const short = MARK.padEnd(MIN_AUTH_SECRET_LENGTH - 1, "x");
    const e = errorOf(() => loadAuthEnv({ ...url, BETTER_AUTH_SECRET: short }));
    expect(e.message).toContain(`al menos ${MIN_AUTH_SECRET_LENGTH} caracteres`);
    expect(e.message).not.toContain(MARK);
  });

  test(`con exactamente ${MIN_AUTH_SECRET_LENGTH} caracteres → válido`, () => {
    const exact = "k".repeat(MIN_AUTH_SECRET_LENGTH);
    expect(loadAuthEnv({ ...url, BETTER_AUTH_SECRET: exact }).BETTER_AUTH_SECRET).toBe(exact);
  });

  test("el secreto por defecto de Better Auth se rechaza aunque supere la longitud mínima", () => {
    expect(BETTER_AUTH_DEFAULT_SECRET.length).toBeGreaterThanOrEqual(MIN_AUTH_SECRET_LENGTH);
    const e = errorOf(() =>
      loadAuthEnv({ ...url, BETTER_AUTH_SECRET: BETTER_AUTH_DEFAULT_SECRET }),
    );
    expect(e.message).toContain("secreto por defecto de Better Auth");
    expect(e.message).not.toContain(BETTER_AUTH_DEFAULT_SECRET);
  });
});

describe("BETTER_AUTH_URL", () => {
  const secret = { BETTER_AUTH_SECRET: SECRET };

  test("ausente → falta", () => {
    const e = errorOf(() => loadAuthEnv(secret));
    expect(e.variables).toEqual(["BETTER_AUTH_URL"]);
    expect(e.message).toContain("Falta BETTER_AUTH_URL");
  });

  test.each(["http://127.0.0.1:3000", "https://ruwaqmaqui.example"])("válida: %p", (value) => {
    expect(loadAuthEnv({ ...secret, BETTER_AUTH_URL: value }).BETTER_AUTH_URL).toBe(value);
  });

  test.each([
    ["no es URL", `no-es-una-url-${MARK}`, "debe ser una URL http:// o https://"],
    ["otro esquema", `ftp://${MARK}.example`, "debe ser una URL http:// o https://"],
    ["con credenciales", `https://user:${MARK}@ruwaqmaqui.example`, "no debe incluir credenciales"],
  ])("rechaza %s sin repetir el valor", (_, value, expected) => {
    const e = errorOf(() => loadAuthEnv({ ...secret, BETTER_AUTH_URL: value }));
    expect(e.message).toContain(expected);
    expect(e.message).not.toContain(MARK);
  });
});

describe("configuración completa del servidor", () => {
  test("válida: PORT y NODE_ENV toman sus valores por defecto", () => {
    expect(loadServerEnv(valid)).toEqual({ ...valid, PORT: 3000, NODE_ENV: "development" });
  });

  test("PORT y NODE_ENV explícitos", () => {
    const env = loadServerEnv({ ...valid, PORT: "8080", NODE_ENV: "production" });
    expect(env.PORT).toBe(8080);
    expect(env.NODE_ENV).toBe("production");
  });

  test.each(["0", "65536", "abc", "30.5"])("PORT inválido: %p", (port) => {
    expect(errorOf(() => loadServerEnv({ ...valid, PORT: port })).variables).toEqual(["PORT"]);
  });

  test("NODE_ENV desconocido", () => {
    expect(errorOf(() => loadServerEnv({ ...valid, NODE_ENV: "prod" })).variables).toEqual([
      "NODE_ENV",
    ]);
  });

  test("sin nada: informa de las tres obligatorias a la vez", () => {
    const e = errorOf(() => loadServerEnv({}));
    expect(e.variables).toEqual(["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"]);
    expect(e.message).toContain(".env.example");
  });

  test("todo inválido: un mensaje por variable y ningún valor recibido en el texto", () => {
    const e = errorOf(() =>
      loadServerEnv({
        DATABASE_URL: `mysql://user:${MARK}@h/x`,
        BETTER_AUTH_SECRET: MARK,
        BETTER_AUTH_URL: `ftp://${MARK}`,
        PORT: MARK,
        NODE_ENV: MARK,
      }),
    );
    expect(e.variables.sort()).toEqual(
      ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "DATABASE_URL", "NODE_ENV", "PORT"].sort(),
    );
    expect(e.message).not.toContain(MARK);
    expect(JSON.stringify(e)).not.toContain(MARK);
  });

  test("las variables ajenas al esquema se ignoran y no se devuelven", () => {
    const env = loadServerEnv({ ...valid, OTRA_VARIABLE: MARK });
    expect(JSON.stringify(env)).not.toContain(`OTRA_VARIABLE`);
  });
});
