import { describe, expect, test } from "bun:test";
import { isDevServerOrigin } from "./api-proxy";

describe("isDevServerOrigin", () => {
  test("acepta el origen del propio servidor de Vite", () => {
    for (const o of ["http://localhost:5173", "http://127.0.0.1:5173", "http://[::1]:5173"])
      expect(isDevServerOrigin(o, 5173)).toBe(true);
  });

  test("rechaza cualquier otro origen, que Better Auth seguirá bloqueando", () => {
    for (const o of [
      undefined,
      "",
      "null",
      "https://evil.example",
      "http://localhost:3000",
      "http://localhost:51730",
      "https://localhost:5173",
      "http://localhost.evil.example:5173",
      "http://localhost:5173/path",
    ])
      expect(isDevServerOrigin(o, 5173)).toBe(false);
  });
});
