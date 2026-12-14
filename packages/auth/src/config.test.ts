// T17: packages/auth usa la configuración validada por @ruwaqmaqui/config.
// Cada caso importa el módulo en un subproceso con un entorno controlado (nunca el del desarrollador).
// Sin infraestructura: DATABASE_URL apunta a un puerto local cerrado y postgres.js no conecta al importar.
import { describe, expect, test } from "bun:test";
import path from "node:path";

const packageDir = path.join(import.meta.dir, "..");
const MARK = "marca-sensible-9c1d";
const SECRET = `${crypto.randomUUID()}${crypto.randomUUID()}-${MARK}`;
const BASE = {
  DATABASE_URL: "postgres://unused:unused@127.0.0.1:1/unused",
  BETTER_AUTH_SECRET: SECRET,
  BETTER_AUTH_URL: "http://127.0.0.1:3999",
};

async function run(env: Record<string, string | undefined>, code: string) {
  const clean: Record<string, string> = { PATH: process.env.PATH ?? "" };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) clean[k] = v;
  const proc = Bun.spawn([process.execPath, "-e", code], {
    cwd: packageDir,
    env: clean,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode, output: stdout + stderr };
}

const importAuth = `await import("./src/auth"); console.log("importado");`;

describe("configuración de Better Auth (sin infraestructura)", () => {
  test.each([
    ["sin BETTER_AUTH_SECRET", { BETTER_AUTH_SECRET: undefined }, "Falta BETTER_AUTH_SECRET"],
    ["sin BETTER_AUTH_URL", { BETTER_AUTH_URL: undefined }, "Falta BETTER_AUTH_URL"],
    [
      "secreto corto",
      { BETTER_AUTH_SECRET: `${MARK}-corto` },
      "BETTER_AUTH_SECRET debe tener al menos 32 caracteres",
    ],
    [
      "secreto por defecto de Better Auth",
      { BETTER_AUTH_SECRET: "better-auth-secret-12345678901234567890" },
      "secreto por defecto de Better Auth",
    ],
    [
      "URL base inválida",
      { BETTER_AUTH_URL: `no-es-url-${MARK}` },
      "BETTER_AUTH_URL debe ser una URL http:// o https://",
    ],
  ])(
    "%s → no se puede importar, con un error que nombra la variable",
    async (_, override, expected) => {
      const r = await run({ ...BASE, ...override }, importAuth);
      expect(r.exitCode).not.toBe(0);
      expect(r.stdout).not.toContain("importado");
      expect(r.output).toContain(expected);
      expect(r.output).not.toContain(MARK);
    },
  );

  test("con configuración válida, Better Auth usa exactamente el secreto y la URL validados", async () => {
    const r = await run(
      BASE,
      `const { auth } = await import("./src/auth");
       const ctx = await auth.$context;
       const { closeDatabase } = await import("@ruwaqmaqui/db");
       await closeDatabase();
       console.log(JSON.stringify({
         sameSecret: ctx.secret === process.env.BETTER_AUTH_SECRET,
         baseURL: ctx.baseURL,
         trustedOrigins: ctx.trustedOrigins,
         secure: ctx.authCookies.sessionToken.attributes.secure,
       }));`,
    );
    expect(r.exitCode).toBe(0);
    expect(JSON.parse(r.stdout.trim().split("\n").at(-1) ?? "{}")).toEqual({
      sameSecret: true,
      baseURL: "http://127.0.0.1:3999/api/auth",
      trustedOrigins: ["http://127.0.0.1:3999"],
      secure: false,
    });
    // Ni el aviso de baseURL ausente ni el de secreto por defecto o corto.
    expect(r.output).not.toContain("Base URL is not set");
    expect(r.output).not.toMatch(/default secret|at least 32 characters/i);
    expect(r.output).not.toContain(MARK);
  });
});
