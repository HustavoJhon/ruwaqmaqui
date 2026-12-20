import { afterAll, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalMediaStorage } from "./LocalMediaStorage";

const root = await mkdtemp(join(tmpdir(), "catalog-media-"));
afterAll(() => rm(root, { recursive: true, force: true }));

test("guarda, lee y borra por clave, sin dejar temporales", async () => {
  const storage = new LocalMediaStorage(root);
  const bytes = new Uint8Array([1, 2, 3]);
  await storage.put("products/abc/def.png", bytes, "image/png");
  expect(await storage.get("products/abc/def.png")).toEqual({ bytes, contentType: "image/png" });
  expect(await readdir(join(root, "products/abc"))).toEqual(["def.png"]);
  await storage.delete("products/abc/def.png");
  expect(await storage.get("products/abc/def.png")).toBeNull();
  await storage.delete("products/abc/def.png");
});

test("rechaza claves que saldrían del directorio o con tipos no admitidos", async () => {
  const storage = new LocalMediaStorage(root);
  for (const key of [
    "../x.png",
    "products/../../x.png",
    "/etc/passwd",
    "products/a.svg",
    "a//b.png",
    ".png",
  ]) {
    expect(storage.put(key, new Uint8Array([1]), "image/png")).rejects.toThrow();
    expect(await storage.get(key)).toBeNull();
  }
});
