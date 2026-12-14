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

beforeAll(async () => {
  const server = (await import("./main")).default;
  fetchApi = server.fetch;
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

describe("CORS (sin cambios: no se abre a orígenes ajenos)", () => {
  test("GET con Origin ajeno no recibe Access-Control-Allow-Origin", async () => {
    const res = await request("/api/auth/ok", { headers: { Origin: "https://evil.example" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("preflight OPTIONS con Origin ajeno no recibe Access-Control-Allow-Origin", async () => {
    const res = await request("/api/auth/ok", {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" },
    });
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});
