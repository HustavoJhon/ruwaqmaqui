// T17: apps/api no arranca sin una configuración válida. Arranca el servidor real (`bun src/main.ts`)
// en un subproceso con un entorno controlado. Sin infraestructura: ningún caso llega a conectar.
import { describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";

setDefaultTimeout(30_000);

const apiDir = path.join(import.meta.dir, "..");
const MARK = "marca-sensible-4e2b";
const VALID = {
  DATABASE_URL: `postgres://user:${MARK}@127.0.0.1:1/x`, // puerto cerrado: nunca hay base
  BETTER_AUTH_SECRET: `${crypto.randomUUID()}${crypto.randomUUID()}${MARK}`,
  BETTER_AUTH_URL: "http://127.0.0.1:3999",
  PORT: "39999", // nunca llega a escuchar: falla antes (configuración o conexión)
};

async function start(env: Record<string, string | undefined>) {
  const clean: Record<string, string> = { PATH: process.env.PATH ?? "" };
  for (const [k, v] of Object.entries(env)) if (v !== undefined) clean[k] = v;
  const proc = Bun.spawn([process.execPath, "src/main.ts"], {
    cwd: apiDir,
    env: clean,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const timer = setTimeout(() => proc.kill(), 20_000);
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  clearTimeout(timer);
  return { exitCode, output: stdout + stderr };
}

describe("arranque de apps/api con configuración inválida (sin infraestructura)", () => {
  test("sin ninguna variable: no sirve y enumera las tres obligatorias", async () => {
    const r = await start({});
    expect(r.exitCode).not.toBe(0);
    expect(r.output).not.toContain("Server running");
    expect(r.output).toContain("Configuración de entorno inválida");
    expect(r.output).toContain("Falta DATABASE_URL");
    expect(r.output).toContain("Falta BETTER_AUTH_SECRET");
    expect(r.output).toContain("Falta BETTER_AUTH_URL");
  });

  test.each([
    ["DATABASE_URL", { DATABASE_URL: undefined }, "Falta DATABASE_URL"],
    ["BETTER_AUTH_SECRET", { BETTER_AUTH_SECRET: undefined }, "Falta BETTER_AUTH_SECRET"],
    ["BETTER_AUTH_URL", { BETTER_AUTH_URL: undefined }, "Falta BETTER_AUTH_URL"],
    [
      "DATABASE_URL mysql://",
      { DATABASE_URL: `mysql://u:${MARK}@127.0.0.1/x` },
      "DATABASE_URL debe usar postgres://",
    ],
    [
      "secreto por defecto",
      { BETTER_AUTH_SECRET: "better-auth-secret-12345678901234567890" },
      "secreto por defecto de Better Auth",
    ],
    ["secreto corto", { BETTER_AUTH_SECRET: MARK }, "BETTER_AUTH_SECRET debe tener al menos 32"],
    ["PORT inválido", { PORT: MARK }, "PORT debe ser un número entero"],
  ])("%s: no sirve y nombra la variable, sin repetir valores", async (_, override, expected) => {
    const r = await start({ ...VALID, ...override });
    expect(r.exitCode).not.toBe(0);
    expect(r.output).not.toContain("Server running");
    expect(r.output).toContain(expected);
    expect(r.output).not.toContain(MARK);
  });

  test("configuración válida pero PostgreSQL inaccesible: la validación pasa y falla la conexión (T15)", async () => {
    const r = await start(VALID);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).not.toContain("Configuración de entorno inválida");
    expect(r.output).toContain("No se pudo conectar a PostgreSQL (127.0.0.1:1/x)");
    expect(r.output).not.toContain("Server running");
    expect(r.output).not.toContain(MARK);
  });
});
