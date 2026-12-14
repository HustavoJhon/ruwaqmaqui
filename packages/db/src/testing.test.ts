// T20 (ADR-0006 D8): testDatabaseUrl() omite las pruebas de integración en local sin TEST_DATABASE_URL,
// pero en CI la exige. Sin infraestructura: solo se manipulan CI y TEST_DATABASE_URL, y se restauran.
import { afterEach, describe, expect, test } from "bun:test";
import { isCi, testDatabaseUrl } from "../testing";

const saved = { CI: process.env.CI, TEST_DATABASE_URL: process.env.TEST_DATABASE_URL };

function setEnv(env: { CI?: string; TEST_DATABASE_URL?: string }) {
  for (const key of ["CI", "TEST_DATABASE_URL"] as const) {
    const value = env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => setEnv(saved));

describe("isCi", () => {
  test.each([
    [undefined, false],
    ["", false],
    ["false", false],
    ["0", false],
    ["FALSE", false],
    ["true", true],
    ["1", true],
    ["TRUE", true],
  ])("CI=%p → %p", (value, expected) => {
    setEnv({ CI: value });
    expect(isCi()).toBe(expected);
  });
});

describe("testDatabaseUrl", () => {
  test("en local, sin TEST_DATABASE_URL, devuelve undefined (las pruebas se omiten)", () => {
    setEnv({});
    expect(testDatabaseUrl()).toBeUndefined();
    setEnv({ CI: "false" });
    expect(testDatabaseUrl()).toBeUndefined();
  });

  test("en CI, sin TEST_DATABASE_URL, falla con un error claro", () => {
    setEnv({ CI: "true" });
    expect(() => testDatabaseUrl()).toThrow("TEST_DATABASE_URL es obligatoria en CI");
    setEnv({ CI: "true", TEST_DATABASE_URL: "" });
    expect(() => testDatabaseUrl()).toThrow("TEST_DATABASE_URL es obligatoria en CI");
  });

  test("en CI, con una URL local válida, la devuelve", () => {
    const url = "postgres://ci:ci@127.0.0.1:5432/ruwaqmaqui_test";
    setEnv({ CI: "true", TEST_DATABASE_URL: url });
    expect(testDatabaseUrl()).toBe(url);
  });

  test.each([
    ["host no local", "postgres://ci:marca-t20@db.example.com:5432/x", "base de datos local"],
    ["esquema no postgres", "mysql://ci:marca-t20@127.0.0.1:5432/x", "debe usar postgres://"],
    ["URL mal formada", "postgres//ci:marca-t20@127.0.0.1/x", "no es una URL válida"],
  ])("en CI y en local, rechaza %s sin repetir la URL", (_, url, expected) => {
    for (const ci of [undefined, "true"]) {
      setEnv({ CI: ci, TEST_DATABASE_URL: url });
      let message = "";
      try {
        testDatabaseUrl();
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain(expected);
      expect(message).not.toContain("marca-t20");
    }
  });
});
