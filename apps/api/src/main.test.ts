import { beforeAll, describe, expect, test } from "bun:test";

// main.ts importa @ruwaqmaqui/db (vía @ruwaqmaqui/auth), que exige DATABASE_URL al importarse.
// Estas pruebas no consultan la base (/api/auth/ok no la usa) y postgres.js no conecta al importar,
// así que basta una URL local a un puerto cerrado. Se fija siempre (no `??=`): una prueba nunca
// hereda el DATABASE_URL del entorno, y cualquier consulta accidental falla en vez de tocar una base real.
process.env.DATABASE_URL = "postgres://unused:unused@127.0.0.1:1/unused";
// T17: la configuración completa es obligatoria. Secreto aleatorio de esta ejecución; URL local.
process.env.BETTER_AUTH_SECRET = crypto.randomUUID() + crypto.randomUUID();
process.env.BETTER_AUTH_URL = "http://localhost";

let fetchApi: (request: Request) => Response | Promise<Response>;

const ERROR_ROUTE = "/api/__t22-prueba-error";

beforeAll(async () => {
  const { app } = await import("./main");
  // T22: ruta solo de estas pruebas, registrada antes de la primera petición (después Hono ya no
  // admite rutas nuevas). Su error se registra en stderr como una línea JSON.
  app.get(ERROR_ROUTE, () => {
    throw new Error("error provocado por main.test.ts (T22)");
  });
  fetchApi = app.fetch;
});

const request = (path: string, init?: RequestInit) =>
  fetchApi(new Request(`http://localhost${path}`, init));

describe("rutas /api/auth/*", () => {
  test("GET /api/auth/ok llega al handler de Better Auth", async () => {
    const res = await request("/api/auth/ok");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  test("una ruta fuera de /api/auth sigue respondiendo 404", async () => {
    const res = await request("/api/no-existe");
    expect(res.status).toBe(404);
  });
});

describe("GET /health (T23)", () => {
  test("con la base de estas pruebas inaccesible (puerto cerrado): 503, sin credenciales", async () => {
    const { UNHEALTHY_BODY } = await import("./health");
    // Consulta real con el cliente de @ruwaqmaqui/db; el aviso se registra en stdout como JSON.
    const res = await request("/health");
    expect(res.status).toBe(503);
    const body = await res.text();
    expect(JSON.parse(body)).toEqual(UNHEALTHY_BODY);
    expect(body).not.toContain("unused");
    expect(body).not.toContain("127.0.0.1");
  });

  test("no requiere autenticación ni pasa por CORS", async () => {
    const res = await request("/health", { headers: { Origin: "https://evil.example" } });
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("errores no controlados (T22)", () => {
  test("la app de main.ts responde un 500 genérico con el handler de ./errors", async () => {
    const { INTERNAL_ERROR_BODY } = await import("./errors");
    const res = await request(ERROR_ROUTE);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual(INTERNAL_ERROR_BODY);
  });
});

describe("CORS (US-02.2.1)", () => {
  // BETTER_AUTH_URL = http://localhost; bun test fija NODE_ENV=test: solo el origen de la API.
  test("Origin ajeno: 403 sin Access-Control-Allow-Origin, también en el preflight", async () => {
    for (const res of [
      await request("/api/auth/ok", { headers: { Origin: "https://evil.example" } }),
      await request("/api/auth/ok", {
        method: "OPTIONS",
        headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" },
      }),
    ]) {
      expect(res.status).toBe(403);
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  test("el origen de la propia API recibe CORS con ese origen exacto", async () => {
    const res = await request("/api/auth/ok", { headers: { Origin: "http://localhost" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost");
  });

  test("en pruebas no se aceptan los orígenes de Vite (solo en development)", async () => {
    const res = await request("/api/auth/ok", { headers: { Origin: "http://localhost:5173" } });
    expect(res.status).toBe(403);
  });

  test("sin Origin, la API responde como siempre", async () => {
    const res = await request("/api/auth/ok");
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});
