import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { CORS_MAX_AGE_SECONDS, createCorsMiddleware, ORIGIN_NOT_ALLOWED_BODY } from "./cors";

const API = "http://127.0.0.1:3000";
const WEB = "https://web.example.com";
let handled = 0;

const app = new Hono();
app.use("/api/*", createCorsMiddleware([API, WEB]));
// Como Better Auth: el handler devuelve un Response propio, no c.json().
app.on(["GET", "POST"], "/api/auth/*", () => {
  handled++;
  return Response.json({ ok: true });
});
app.get("/api/craft-taxonomy/crafts", (c) => {
  handled++;
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ crafts: [] });
});
app.get("/health", (c) => c.json({ status: "ok" }));

const req = (path: string, init: RequestInit = {}) => app.request(path, init);
const preflight = (path: string, origin: string, method = "POST") =>
  req(path, {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": method,
      "Access-Control-Request-Headers": "content-type",
    },
  });

describe("CORS de /api/* con orígenes permitidos", () => {
  test("GET desde un origen permitido: ese origen exacto, con credenciales y Vary", async () => {
    const res = await req("/api/craft-taxonomy/crafts", { headers: { Origin: WEB } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
    expect(res.headers.get("vary")).toContain("Origin");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
  });

  test("POST a Better Auth desde un origen permitido llega al handler con CORS", async () => {
    const before = handled;
    const res = await req("/api/auth/sign-in/email", {
      method: "POST",
      headers: { Origin: WEB, "Content-Type": "application/json" },
      body: "{}",
    });
    expect(res.status).toBe(200);
    expect(handled).toBe(before + 1);
    expect(res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
  });

  test("el origen de la propia API también está permitido (web servida por la API)", async () => {
    const res = await req("/api/auth/sign-in/email", { method: "POST", headers: { Origin: API } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe(API);
  });

  test("preflight permitido: 204 con métodos, cabeceras y max-age, sin llegar al handler", async () => {
    const before = handled;
    const res = await preflight("/api/auth/sign-up/email", WEB);
    expect(res.status).toBe(204);
    expect(handled).toBe(before);
    expect(res.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
    expect(res.headers.get("access-control-allow-methods")).toBe("GET,POST,PUT,DELETE,OPTIONS");
    expect(res.headers.get("access-control-allow-headers")?.toLowerCase()).toBe("content-type");
    expect(res.headers.get("access-control-max-age")).toBe(String(CORS_MAX_AGE_SECONDS));
  });

  test("sin Origin (mismo origen, curl): pasa sin cabeceras CORS", async () => {
    const res = await req("/api/craft-taxonomy/crafts");
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
    expect(res.headers.get("vary")).toContain("Origin");
  });
});

describe("CORS de /api/* con orígenes desconocidos", () => {
  const unknown = [
    "https://evil.example",
    "null",
    "http://127.0.0.1:3001",
    "https://web.example.com.evil.example",
    "https://sub.web.example.com",
    "http://web.example.com",
    `${WEB}/`,
    "",
  ];

  for (const origin of unknown) {
    test(`Origin ${JSON.stringify(origin)}: 403 sin cabeceras CORS ni handler`, async () => {
      const before = handled;
      for (const res of [
        await req("/api/craft-taxonomy/crafts", { headers: { Origin: origin } }),
        await req("/api/auth/sign-up/email", {
          method: "POST",
          headers: { Origin: origin, "Content-Type": "application/json" },
          body: "{}",
        }),
        await preflight("/api/auth/sign-up/email", origin),
      ]) {
        expect(res.status).toBe(403);
        expect(await res.json()).toEqual(ORIGIN_NOT_ALLOWED_BODY);
        expect(res.headers.get("access-control-allow-origin")).toBeNull();
        expect(res.headers.get("access-control-allow-credentials")).toBeNull();
      }
      expect(handled).toBe(before);
    });
  }

  test("nunca responde con el comodín *", async () => {
    for (const origin of [WEB, API, "https://evil.example"]) {
      const res = await preflight("/api/auth/ok", origin, "GET");
      expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
    }
  });

  test("fuera de /api (p. ej. /health) no aplica CORS", async () => {
    const res = await req("/health", { headers: { Origin: "https://evil.example" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});
