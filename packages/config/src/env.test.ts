// T17: validación de variables de entorno. Pruebas puras: el origen se pasa explícito, sin leer
// process.env, sin red ni base de datos.
import { describe, expect, test } from "bun:test";
import {
  BETTER_AUTH_DEFAULT_SECRET,
  DEFAULT_MEDIA_STORAGE_DIR,
  DEV_WEB_ORIGINS,
  EnvError,
  loadAuthEnv,
  loadDatabaseEnv,
  loadServerEnv,
  MIN_AUTH_SECRET_LENGTH,
  resolveAllowedOrigins,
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
    expect(loadServerEnv(valid)).toEqual({
      ...valid,
      PORT: 3000,
      NODE_ENV: "development",
      CORS_ALLOWED_ORIGINS: [],
      MEDIA_STORAGE_DIR: DEFAULT_MEDIA_STORAGE_DIR,
    });
  });

  test("MEDIA_STORAGE_DIR: por defecto en .data/media; se acepta otra ruta; no con espacios en los extremos", () => {
    expect(DEFAULT_MEDIA_STORAGE_DIR).toBe(".data/media");
    expect(
      loadServerEnv({ ...valid, MEDIA_STORAGE_DIR: "/var/lib/ruwaqmaqui/media" }).MEDIA_STORAGE_DIR,
    ).toBe("/var/lib/ruwaqmaqui/media");
    expect(
      errorOf(() => loadServerEnv({ ...valid, MEDIA_STORAGE_DIR: " media" })).variables,
    ).toEqual(["MEDIA_STORAGE_DIR"]);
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

describe("CORS_ALLOWED_ORIGINS (US-02.2.1)", () => {
  const origins = (value: string | undefined, NODE_ENV?: string) =>
    loadServerEnv({ ...valid, CORS_ALLOWED_ORIGINS: value, NODE_ENV }).CORS_ALLOWED_ORIGINS;

  test("omitida o vacía: ningún origen adicional", () => {
    expect(origins(undefined)).toEqual([]);
    expect(origins("")).toEqual([]);
    expect(origins("   ")).toEqual([]);
  });

  test("lista de orígenes exactos, con espacios tolerados y sin duplicados", () => {
    expect(
      origins(" https://web.example.com , http://localhost:4173,https://web.example.com"),
    ).toEqual(["https://web.example.com", "http://localhost:4173"]);
  });

  test.each([
    ["el comodín *", "*", "no admite comodines"],
    ["un subdominio comodín", "https://*.example.com", "no admite comodines"],
    ["un elemento vacío", "https://a.example,,https://b.example", "está vacío"],
    ["una barra final", "https://web.example.com/", "origen exacto"],
    ["una ruta", "https://web.example.com/app", "origen exacto"],
    ["una consulta", "https://web.example.com?x=1", "origen exacto"],
    ["mayúsculas en el host", "https://Web.Example.com", "origen exacto"],
    ["el puerto por defecto explícito", "https://web.example.com:443", "origen exacto"],
    ["credenciales", "https://user:pass@web.example.com", "credenciales"],
    ["otro esquema", "ftp://web.example.com", "http:// o https://"],
    ["texto sin esquema", "web.example.com", "http:// o https://"],
    ["la cadena null", "null", "http:// o https://"],
  ])("rechaza %s", (_, value, expected) => {
    const e = errorOf(() => loadServerEnv({ ...valid, CORS_ALLOWED_ORIGINS: value }));
    expect(e.variables).toEqual(["CORS_ALLOWED_ORIGINS"]);
    expect(e.message).toContain(expected);
  });

  test("el error indica la posición, no el valor", () => {
    const e = errorOf(() =>
      loadServerEnv({ ...valid, CORS_ALLOWED_ORIGINS: `https://ok.example,https://${MARK}/x` }),
    );
    expect(e.message).toContain("elemento 2");
    expect(e.message).not.toContain(MARK);
  });

  test("en producción solo admite https://", () => {
    expect(origins("https://web.example.com", "production")).toEqual(["https://web.example.com"]);
    const e = errorOf(() =>
      loadServerEnv({
        ...valid,
        NODE_ENV: "production",
        CORS_ALLOWED_ORIGINS: "https://web.example.com,http://web.example.com",
      }),
    );
    expect(e.variables).toEqual(["CORS_ALLOWED_ORIGINS"]);
    expect(e.message).toContain("solo admite orígenes https://");
  });

  test("loadAuthEnv también la valida (Better Auth usa la misma lista)", () => {
    const e = errorOf(() => loadAuthEnv({ ...valid, CORS_ALLOWED_ORIGINS: "*" }));
    expect(e.variables).toEqual(["CORS_ALLOWED_ORIGINS"]);
  });
});

describe("resolveAllowedOrigins", () => {
  const resolve = (NODE_ENV: string, CORS_ALLOWED_ORIGINS?: string, url = valid.BETTER_AUTH_URL) =>
    resolveAllowedOrigins(
      loadAuthEnv({ ...valid, BETTER_AUTH_URL: url, NODE_ENV, CORS_ALLOWED_ORIGINS }),
    );

  test("desarrollo: la API y el servidor de Vite", () => {
    expect(resolve("development")).toEqual(["http://127.0.0.1:3000", ...DEV_WEB_ORIGINS]);
  });

  test("producción: solo la API y los orígenes configurados; nunca los locales de Vite", () => {
    expect(resolve("production", undefined, "https://api.example.com")).toEqual([
      "https://api.example.com",
    ]);
    const list = resolve("production", "https://web.example.com", "https://api.example.com/base/");
    expect(list).toEqual(["https://api.example.com", "https://web.example.com"]);
    for (const dev of DEV_WEB_ORIGINS) expect(list).not.toContain(dev);
  });

  test("pruebas: sin orígenes de Vite", () => {
    expect(resolve("test")).toEqual(["http://127.0.0.1:3000"]);
  });

  test("nunca contiene un comodín ni duplicados", () => {
    const list = resolve("development", "http://localhost:5173,http://127.0.0.1:3000");
    expect(list).toEqual([
      "http://127.0.0.1:3000",
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ]);
    expect(list.some((o) => o.includes("*"))).toBe(false);
  });
});
