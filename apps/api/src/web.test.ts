import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Hono } from "hono";
import { isClientRoute, mountWeb } from "./web";

describe("isClientRoute", () => {
  test("rutas de la web: sí", () => {
    for (const p of ["/", "/crafts", "/crafts/01a2828e-5402-701d-adad-1e802c908a61", "/login"])
      expect(isClientRoute(p)).toBe(true);
  });
  test("API, /health y archivos: no", () => {
    for (const p of [
      "/api",
      "/api/x",
      "/api/craft-taxonomy/crafts",
      "/health",
      "/assets/a.js",
      "/favicon.ico",
    ])
      expect(isClientRoute(p)).toBe(false);
  });
});

describe("mountWeb (web compilada en producción)", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ruwaqmaqui-web-"));
  mkdirSync(path.join(root, "assets"));
  writeFileSync(path.join(root, "index.html"), "<!doctype html><title>web</title>");
  writeFileSync(path.join(root, "assets", "app.js"), "console.log(1)");
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  const app = new Hono();
  app.get("/api/ok", (c) => c.json({ ok: true }));
  mountWeb(app, root);
  const get = (p: string) => app.request(p);

  test("sirve index.html y los assets existentes", async () => {
    expect(await (await get("/")).text()).toContain("<title>web</title>");
    const asset = await get("/assets/app.js");
    expect(asset.status).toBe(200);
    expect(await asset.text()).toBe("console.log(1)");
  });

  test("una ruta del cliente (entrada directa o recarga) recibe index.html", async () => {
    for (const p of ["/crafts", "/crafts/01a2828e-5402-701d-adad-1e802c908a61", "/login"]) {
      const res = await get(p);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect(await res.text()).toContain("<title>web</title>");
    }
  });

  test("no tapa la API ni los 404 de API o de assets", async () => {
    expect(await (await get("/api/ok")).json()).toEqual({ ok: true });
    expect((await get("/api/no-existe")).status).toBe(404);
    expect((await get("/assets/no-existe.js")).status).toBe(404);
  });

  test("solo GET: un POST a una ruta del cliente no recibe la web", async () => {
    expect((await app.request("/crafts", { method: "POST" })).status).toBe(404);
  });
});
