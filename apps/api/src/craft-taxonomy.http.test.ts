// EPIC-04 (US-04.1.1): la taxonomía de oficios por HTTP real contra apps/api conectada a PostgreSQL.
//
// - apps/api se arranca como proceso propio (`bun src/main.ts`) con DATABASE_URL = TEST_DATABASE_URL (local y
//   migrada), igual que auth.http.test.ts: main.ts fija su conexión al importarse.
// - Las pruebas crean sus propios términos (slugs únicos por ejecución) y los borran al terminar; no dependen
//   de que la base tenga cargada la semilla.
// - Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";
import { generateId } from "@ruwaqmaqui/core";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";

setDefaultTimeout(30_000);

const url = testDatabaseUrl();

describe.skipIf(!url)("craft-taxonomy por HTTP sobre PostgreSQL", () => {
  const suffix = crypto.randomUUID().slice(0, 8);
  const craft = { id: generateId(), slug: `t-alfareria-${suffix}`, name: "Alfarería de prueba" };
  const retired = { id: generateId(), slug: `t-retirado-${suffix}`, name: "Oficio retirado" };
  const techniques = [
    { id: generateId(), slug: "torno", name: "Torno" },
    { id: generateId(), slug: "brunido", name: "Bruñido" },
  ];
  let sql: ReturnType<typeof createTestSql>;
  let proc: Bun.Subprocess<"ignore", "pipe", "pipe"> | undefined;
  let logs = "";
  let base = "";

  beforeAll(async () => {
    sql = createTestSql();
    await sql`insert into craft_terms (id, slug, name, description, locale)
      values (${craft.id}, ${craft.slug}, ${craft.name}, 'Oficio de prueba.', 'es')`;
    await sql`insert into craft_terms (id, slug, name, description, locale, deleted_at)
      values (${retired.id}, ${retired.slug}, ${retired.name}, '', 'es', now())`;
    for (const t of techniques) {
      await sql`insert into technique_terms (id, craft_id, slug, name, description, locale)
        values (${t.id}, ${craft.id}, ${t.slug}, ${t.name}, '', 'es')`;
    }

    const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
    const port = probe.port;
    await probe.stop(true);
    base = `http://127.0.0.1:${port}`;
    proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        PORT: String(port),
        DATABASE_URL: url ?? "",
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: base,
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    void (async () => {
      for await (const chunk of proc.stdout) logs += new TextDecoder().decode(chunk);
    })();
    void (async () => {
      for await (const chunk of proc.stderr) logs += new TextDecoder().decode(chunk);
    })();
    for (let i = 0; i < 80; i++) {
      if (proc.exitCode !== null) throw new Error(`apps/api terminó al arrancar:\n${logs}`);
      if (
        await fetch(`${base}/health`).then(
          (r) => r.ok,
          () => false,
        )
      )
        return;
      await Bun.sleep(100);
    }
    throw new Error(`apps/api no respondió:\n${logs}`);
  });

  afterAll(async () => {
    proc?.kill("SIGTERM");
    await proc?.exited;
    await sql`delete from technique_terms where craft_id = ${craft.id}`;
    await sql`delete from craft_terms where id in (${craft.id}, ${retired.id})`;
    await sql.end();
  });

  const get = (p: string) => fetch(`${base}/api/craft-taxonomy${p}`);

  test("GET /crafts lista los oficios vigentes, sin sesión, y no los retirados", async () => {
    const res = await get("/crafts");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
    const { crafts } = (await res.json()) as { crafts: Record<string, string>[] };
    const mine = crafts.find((c) => c.id === craft.id);
    expect(mine).toEqual({
      id: craft.id,
      slug: craft.slug,
      name: craft.name,
      description: "Oficio de prueba.",
      locale: "es",
    });
    expect(crafts.some((c) => c.id === retired.id)).toBe(false);
  });

  test("GET /crafts/:id/techniques devuelve el oficio y sus técnicas ordenadas por nombre", async () => {
    const res = await get(`/crafts/${craft.id}/techniques`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      craft: { id: string };
      techniques: { name: string; craftId: string }[];
    };
    expect(body.craft.id).toBe(craft.id);
    expect(body.techniques.map((t) => [t.name, t.craftId])).toEqual([
      ["Bruñido", craft.id],
      ["Torno", craft.id],
    ]);
  });

  test("un oficio retirado, inexistente o con ID inválido responde 404", async () => {
    for (const p of [
      `/crafts/${retired.id}`,
      `/crafts/${generateId()}/techniques`,
      "/crafts/ceramica",
    ]) {
      const res = await get(p);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: "craft_not_found" });
    }
  });

  test("los registros no incluyen SQL ni la URL de la base", () => {
    expect(logs).not.toContain("select");
    expect(logs).not.toContain(url ?? "");
  });
});
