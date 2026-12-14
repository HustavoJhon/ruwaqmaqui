// T15 (ADR-0006 D4/D8): conexión de runtime a PostgreSQL.
//
// Cada caso importa el paquete en un subproceso con un entorno controlado: DATABASE_URL solo se pone
// si el caso la necesita (nunca se hereda del entorno), y el módulo, que es un singleton, empieza de cero.
// - Sin infraestructura: configuración ausente o inválida y conexión rechazada (127.0.0.1:1, puerto cerrado).
// - Con TEST_DATABASE_URL (local y ya migrada): consultas reales y cierre del pool. Sin ella se omiten.
import { describe, expect, test } from "bun:test";
import path from "node:path";
import { testDatabaseUrl } from "../testing";

const packageDir = path.join(import.meta.dir, "..");
const SECRET = "s3cr3t-no-debe-salir";

async function runWithDatabaseUrl(databaseUrl: string | undefined, code: string) {
  const env: Record<string, string> = { PATH: process.env.PATH ?? "" };
  if (databaseUrl !== undefined) env.DATABASE_URL = databaseUrl;
  const proc = Bun.spawn([process.execPath, "-e", code], {
    cwd: packageDir,
    env,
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
  return { stdout, stderr, exitCode, output: stdout + stderr };
}

const importOnly = `await import("./index"); console.log("importado");`;

describe("configuración de DATABASE_URL (sin infraestructura)", () => {
  test("sin DATABASE_URL, importar el paquete falla nombrando la variable", async () => {
    const r = await runWithDatabaseUrl(undefined, importOnly);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("Falta DATABASE_URL");
    expect(r.stdout).not.toContain("importado");
  });

  test("una ruta de SQLite (el valor antiguo) se rechaza como URL inválida", async () => {
    const r = await runWithDatabaseUrl("/data/sqlite.db", importOnly);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("DATABASE_URL no es una URL válida");
  });

  test("un esquema que no es postgres se rechaza sin repetir la URL", async () => {
    const r = await runWithDatabaseUrl(`mysql://user:${SECRET}@127.0.0.1/x`, importOnly);
    expect(r.exitCode).not.toBe(0);
    expect(r.output).toContain("DATABASE_URL debe usar postgres://");
    expect(r.output).not.toContain(SECRET);
  });

  test("importar no abre conexiones ni crea archivos: con un puerto cerrado, importa sin error", async () => {
    const r = await runWithDatabaseUrl(`postgres://user:${SECRET}@127.0.0.1:1/x`, importOnly);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain("importado");
  });

  test("checkDatabaseConnection con la conexión rechazada da un error claro, sin credenciales", async () => {
    const r = await runWithDatabaseUrl(
      `postgres://user:${SECRET}@127.0.0.1:1/x`,
      `const { checkDatabaseConnection, closeDatabase } = await import("./index");
       try { await checkDatabaseConnection(); console.log("conectado"); }
       catch (e) { console.log(e.message); }
       finally { await closeDatabase(); }`,
    );
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain("No se pudo conectar a PostgreSQL (127.0.0.1:1/x): ECONNREFUSED");
    expect(r.output).not.toContain(SECRET);
    expect(r.output).not.toContain("user:");
  });
});

const url = testDatabaseUrl();

describe.skipIf(!url)("conexión real a PostgreSQL (TEST_DATABASE_URL)", () => {
  test("conecta, consulta con Drizzle, cierra el pool y el proceso termina solo", async () => {
    const r = await runWithDatabaseUrl(
      url,
      `const { checkDatabaseConnection, closeDatabase, db, schema } = await import("./index");
       const { sql } = await import("drizzle-orm");
       await checkDatabaseConnection();
       const users = await db.select().from(schema.users).limit(1);
       const [info] = await db.execute(sql\`select current_setting('server_version_num')::int as version\`);
       await closeDatabase();
       let afterClose = "ok";
       try { await db.select().from(schema.users).limit(1); } catch (e) { afterClose = e.cause?.code ?? e.code ?? e.message; }
       console.log(JSON.stringify({ users: Array.isArray(users), version: info.version, afterClose }));`,
    );
    expect(r.stderr).toBe("");
    expect(r.exitCode).toBe(0);
    const result = JSON.parse(r.stdout.trim()) as {
      users: boolean;
      version: number;
      afterClose: string;
    };
    expect(result.users).toBe(true);
    expect(result.version).toBeGreaterThanOrEqual(180000);
    expect(result.afterClose).toBe("CONNECTION_ENDED");
  });
});
