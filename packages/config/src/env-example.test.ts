// T17 (AC2/AC3): .env.example documenta exactamente las variables del esquema y no contiene
// credenciales utilizables. Lee el archivo de la raíz del repositorio; no toca process.env.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BETTER_AUTH_DEFAULT_SECRET, EnvError, loadServerEnv, serverEnvSchema } from "./env";

const file = readFileSync(path.join(import.meta.dir, "../../../.env.example"), "utf8");
const lines = file.split("\n");

const active = Object.fromEntries(
  lines
    .filter((l) => /^[A-Z][A-Z0-9_]*=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const commented = lines
  .map((l) => /^#\s*([A-Z][A-Z0-9_]*)=/.exec(l)?.[1])
  .filter((k): k is string => k !== undefined);

describe(".env.example", () => {
  test("declara exactamente las variables del esquema del servidor", () => {
    expect(Object.keys(active).sort()).toEqual(Object.keys(serverEnvSchema.shape).sort());
  });

  test("solo TEST_DATABASE_URL aparece comentada (es de pruebas, el runtime no la lee)", () => {
    expect(commented).toEqual(["TEST_DATABASE_URL"]);
  });

  test("copiada tal cual no arranca: el secreto está vacío a propósito", () => {
    try {
      loadServerEnv(active);
      throw new Error("se esperaba un EnvError");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError);
      expect((error as EnvError).variables).toEqual(["BETTER_AUTH_SECRET"]);
    }
  });

  test("con un secreto propio, el resto de valores de ejemplo es válido para el esquema", () => {
    const env = loadServerEnv({ ...active, BETTER_AUTH_SECRET: crypto.randomUUID().repeat(2) });
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe("development");
  });

  test("no contiene credenciales utilizables", () => {
    expect(active.BETTER_AUTH_SECRET).toBe("");
    expect(file).not.toContain(BETTER_AUTH_DEFAULT_SECRET);
    const db = new URL(active.DATABASE_URL ?? "");
    expect([db.username, db.password]).toEqual(["user", "password"]); // marcadores evidentes
    expect(file).not.toMatch(/[0-9a-f]{32,}/i); // ningún secreto o token aleatorio pegado
  });
});
