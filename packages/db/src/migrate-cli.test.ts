// T18: `bun run db:migrate` (drizzle-kit migrate) explica por qué falla, sale con código ≠ 0 y no imprime
// credenciales. Ejecuta el script real de la raíz en un subproceso con un entorno mínimo.
// - Sin infraestructura: URL ausente, mal formada, `mysql://` y puerto cerrado.
// - Con TEST_DATABASE_URL (local y migrada): credenciales incorrectas, base inexistente, migración ya
//   aplicada y migración pendiente sobre una base temporal que se crea y se borra en la prueba.
import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";
import { createTestSql, testDatabaseUrl } from "../testing";

setDefaultTimeout(60_000);

const repoRoot = path.join(import.meta.dir, "../../..");
const MARK = "marcasensiblet18";

async function migrate(databaseUrl: string | undefined) {
  const env: Record<string, string> = { PATH: process.env.PATH ?? "" };
  if (databaseUrl !== undefined) env.DATABASE_URL = databaseUrl;
  const proc = Bun.spawn([process.execPath, "run", "db:migrate"], {
    cwd: repoRoot,
    env,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, output: stdout + stderr };
}

describe("db:migrate sin infraestructura", () => {
  test("sin DATABASE_URL: falla pidiendo la URL de conexión", async () => {
    const r = await migrate(undefined);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain('connection "url"');
  });

  test.each([
    [
      "URL mal formada",
      `postgres//user:${MARK}@127.0.0.1:5432/x`,
      "DATABASE_URL no es una URL válida",
    ],
    [
      "esquema mysql://",
      `mysql://user:${MARK}@127.0.0.1:5432/x`,
      "DATABASE_URL debe usar postgres://",
    ],
  ])("%s: falla con la regla de T17 sin mostrar la URL", async (_, url, expected) => {
    const r = await migrate(url);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain(expected);
    expect(r.output).not.toContain(MARK);
    expect(r.output).not.toContain("applying migrations");
  });

  test("puerto cerrado: «migrations failed» con ECONNREFUSED, sin credenciales", async () => {
    const r = await migrate(`postgres://user:${MARK}@127.0.0.1:1/x`);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("migrations failed");
    expect(r.output).toContain("ECONNREFUSED");
    expect(r.output).not.toContain(MARK);
  });
});

const url = testDatabaseUrl();

describe.skipIf(!url)("db:migrate contra PostgreSQL (TEST_DATABASE_URL)", () => {
  const base = new URL(url ?? "postgres://unused@127.0.0.1/unused");
  const sql = url ? createTestSql() : undefined;
  const tempDb = `t18_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const withDb = (database: string) => {
    const u = new URL(base);
    u.pathname = `/${database}`;
    return u.href;
  };
  const migrations = async (database: string) => {
    const db = createTestSqlFor(withDb(database));
    try {
      const [row] = await db`select count(*)::int as n from drizzle.__drizzle_migrations`;
      return row?.n as number;
    } finally {
      await db.end();
    }
  };

  afterAll(async () => {
    await sql?.unsafe(`drop database if exists "${tempDb}" with (force)`);
    await sql?.end();
  });

  test("credenciales incorrectas: 28P01, sin la contraseña", async () => {
    const u = new URL(base);
    u.password = MARK;
    const r = await migrate(u.href);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("migrations failed");
    expect(r.output).toContain("28P01");
    expect(r.output).not.toContain(MARK);
    if (base.password) expect(r.output).not.toContain(base.password);
  });

  test("base inexistente: 3D000, sin la contraseña", async () => {
    const r = await migrate(withDb(`${tempDb}_no_existe`));
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("3D000");
    if (base.password) expect(r.output).not.toContain(base.password);
  });

  test("migración ya aplicada: éxito y no se vuelve a registrar", async () => {
    const database = base.pathname.slice(1);
    const before = await migrations(database);
    const r = await migrate(url);
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("migrations applied successfully");
    expect(await migrations(database)).toBe(before);
  });

  test("migración pendiente en una base nueva: se aplica una vez y la segunda no hace nada", async () => {
    await sql?.unsafe(`create database "${tempDb}"`);
    const first = await migrate(withDb(tempDb));
    expect(first.exitCode).toBe(0);
    expect(first.output).toContain("migrations applied successfully");
    const applied = await migrations(tempDb);
    expect(applied).toBeGreaterThanOrEqual(1);
    const second = await migrate(withDb(tempDb));
    expect(second.exitCode).toBe(0);
    expect(await migrations(tempDb)).toBe(applied);
    if (base.password) expect(first.output + second.output).not.toContain(base.password);
  });
});

// Cliente para otra base del mismo servidor local que TEST_DATABASE_URL (ya validado como local).
function createTestSqlFor(databaseUrl: string) {
  const original = process.env.TEST_DATABASE_URL;
  process.env.TEST_DATABASE_URL = databaseUrl;
  try {
    return createTestSql();
  } finally {
    process.env.TEST_DATABASE_URL = original;
  }
}
