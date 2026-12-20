// EPIC-03: perfiles de artesano por HTTP real contra apps/api (proceso propio), Better Auth y PostgreSQL.
//
// - Cuentas reales (registro de Better Auth) con su cookie de sesión. La verificación de email todavía no
//   existe (sin proveedor de correo): para probar la publicación se marca email_verified en la base.
// - La taxonomía se siembra con su semilla idempotente; los usuarios (y por cascada sus perfiles) se borran
//   al terminar. Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import path from "node:path";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";

setDefaultTimeout(30_000);

const url = testDatabaseUrl();
const root = path.join(import.meta.dir, "../../..");

describe.skipIf(!url)("perfiles de artesano por HTTP sobre PostgreSQL", () => {
  const prefix = `prof-${crypto.randomUUID().slice(0, 8)}`;
  let sql: ReturnType<typeof createTestSql>;
  let proc: Bun.Subprocess<"ignore", "pipe", "pipe"> | undefined;
  let logs = "";
  let base = "";
  const terms: Record<string, string> = {};

  beforeAll(async () => {
    sql = createTestSql();
    const seed = Bun.spawnSync(
      [process.execPath, "modules/craft-taxonomy/infrastructure/seed-cli.ts"],
      {
        cwd: root,
        env: { PATH: process.env.PATH ?? "", DATABASE_URL: url ?? "" },
      },
    );
    if (seed.exitCode !== 0) throw new Error(`db:seed falló:\n${seed.stderr}`);
    const pick = async (table: string, slug: string) =>
      (await sql`select id from ${sql(table)} where slug = ${slug} and deleted_at is null`)[0]
        ?.id as string;
    terms.ceramica = await pick("craft_terms", "ceramica");
    terms.textileria = await pick("craft_terms", "textileria");
    terms.torno = await pick("technique_terms", "torno");
    terms.telar = await pick("technique_terms", "telar-de-cintura");
    terms.arcilla = await pick("material_terms", "arcilla");
    terms.puno = await pick("region_terms", "puno");

    const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
    const port = probe.port;
    await probe.stop(true);
    base = `http://127.0.0.1:${port}`;
    proc = Bun.spawn([process.execPath, "src/main.ts"], {
      cwd: path.join(import.meta.dir, ".."),
      env: {
        PATH: process.env.PATH ?? "",
        PORT: String(port),
        NODE_ENV: "test",
        DATABASE_URL: url ?? "",
        BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
        BETTER_AUTH_URL: base,
      },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
    for (const stream of [proc.stdout, proc.stderr])
      void (async () => {
        for await (const chunk of stream) logs += new TextDecoder().decode(chunk);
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
    await sql`delete from users where email like ${`${prefix}-%`}`;
    await sql.end();
  });

  async function signUp(tag: string) {
    const email = `${prefix}-${tag}@example.invalid`;
    const res = await fetch(`${base}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: base },
      body: JSON.stringify({ email, password: `clave-${crypto.randomUUID()}`, name: tag }),
    });
    expect(res.status).toBe(200);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .find((c) => c?.startsWith("better-auth.session_token="));
    return {
      email,
      cookie: cookie ?? "",
      id: ((await res.json()) as { user: { id: string } }).user.id,
    };
  }

  async function call(
    method: string,
    route: string,
    opts: { cookie?: string; body?: unknown } = {},
  ) {
    const headers: Record<string, string> = { origin: base };
    if (opts.cookie) headers.cookie = opts.cookie;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(`${base}/api/artisan-profiles${route}`, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    return { res, json: (await res.json().catch(() => null)) as any };
  }

  const content = () => ({
    displayName: "Taller Pucará",
    workshopName: "Cerámica de los Quispe",
    bio: "Modelamos toritos de Pucará en familia desde hace tres generaciones.",
    story: "Mi abuela aprendió de su madre.\n\nHoy enseño a mis hijos.",
    locale: "es",
    craftId: terms.ceramica,
    techniqueIds: [terms.torno],
    materialIds: [terms.arcilla],
    regionId: terms.puno,
    locality: "Pucará",
    community: "Comunidad de Santiago de Pupuja",
  });

  test("flujo completo: crear, editar, pendiente sin verificar, publicar al verificar y ver en público", async () => {
    const rosa = await signUp("rosa");
    expect((await call("GET", "/me", { cookie: rosa.cookie })).res.status).toBe(404);

    const created = await call("POST", "/me", { cookie: rosa.cookie, body: content() });
    expect(created.res.status).toBe(201);
    const id = created.json.profile.id as string;
    expect(created.json.profile).toMatchObject({ status: "draft", accountVerified: false });
    expect(created.json.profile.display.craft.name).toBe("Cerámica");
    expect(created.json.profile.display.region).toMatchObject({ name: "Puno", countryCode: "PE" });

    const edited = await call("PUT", "/me", {
      cookie: rosa.cookie,
      body: { ...content(), locality: "Pucará, Lampa" },
    });
    expect(edited.json.profile.content.locality).toBe("Pucará, Lampa");

    const pending = await call("POST", "/me/publication", { cookie: rosa.cookie });
    expect(pending.json.profile.status).toBe("pending_verification");
    expect((await call("GET", `/profiles/${id}`)).res.status).toBe(404);

    // Sin proveedor de correo, la verificación se simula en la base.
    await sql`update users set email_verified = true where id = ${rosa.id}`;
    const published = await call("POST", "/me/publication", { cookie: rosa.cookie });
    expect(published.json.profile.status).toBe("published");

    const pub = await call("GET", `/profiles/${id}`);
    expect(pub.res.status).toBe(200);
    expect(pub.json.profile).toMatchObject({
      id,
      displayName: "Taller Pucará",
      community: "Comunidad de Santiago de Pupuja",
      techniques: [{ name: "Torno" }],
      materials: [{ name: "Arcilla" }],
    });
    expect(JSON.stringify(pub.json)).not.toContain(rosa.id);
    expect(JSON.stringify(pub.json)).not.toContain(rosa.email);
    const list = await call("GET", "/profiles");
    expect(list.json.profiles.some((p: { id: string }) => p.id === id)).toBe(true);

    // Persistencia real: la fila está en PostgreSQL con su estado y listas.
    const [row] =
      await sql`select status, technique_ids, material_ids, published_at is not null as has_date
      from artisan_profiles where id = ${id}`;
    expect(row).toMatchObject({
      status: "published",
      technique_ids: [terms.torno],
      has_date: true,
    });

    const unpublished = await call("DELETE", "/me/publication", { cookie: rosa.cookie });
    expect(unpublished.json.profile.status).toBe("draft");
    expect((await call("GET", `/profiles/${id}`)).res.status).toBe(404);
  });

  test("permisos: sin sesión 401; otra cuenta no ve ni toca el perfil ajeno", async () => {
    const ana = await signUp("ana");
    const juan = await signUp("juan");
    await call("POST", "/me", { cookie: ana.cookie, body: content() });

    expect((await call("GET", "/me")).res.status).toBe(401);
    expect((await call("PUT", "/me", { body: content() })).res.status).toBe(401);
    expect(
      (await call("GET", "/me", { cookie: "better-auth.session_token=falsa" })).res.status,
    ).toBe(401);

    expect((await call("GET", "/me", { cookie: juan.cookie })).res.status).toBe(404);
    expect((await call("PUT", "/me", { cookie: juan.cookie, body: content() })).res.status).toBe(
      404,
    );
    expect((await call("POST", "/me/publication", { cookie: juan.cookie })).res.status).toBe(404);
    const [row] =
      await sql`select display_name, account_id from artisan_profiles where account_id = ${ana.id}`;
    expect(row).toEqual({ display_name: "Taller Pucará", account_id: ana.id });
  });

  test("validación contra la taxonomía real y un perfil por cuenta", async () => {
    const luz = await signUp("luz");
    const bad = await call("POST", "/me", {
      cookie: luz.cookie,
      body: { ...content(), techniqueIds: [terms.telar] },
    });
    expect(bad.res.status).toBe(400);
    expect(bad.json.issues).toEqual([{ field: "techniqueIds", code: "not_in_craft" }]);
    expect((await call("POST", "/me", { cookie: luz.cookie, body: content() })).res.status).toBe(
      201,
    );
    expect((await call("POST", "/me", { cookie: luz.cookie, body: content() })).res.status).toBe(
      409,
    );
  });

  test("una web ajena no puede escribir: CORS responde 403 antes de llegar al módulo", async () => {
    const eva = await signUp("eva");
    const res = await fetch(`${base}/api/artisan-profiles/me`, {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        cookie: eva.cookie,
        "content-type": "application/json",
      },
      body: JSON.stringify(content()),
    });
    expect(res.status).toBe(403);
    expect((await call("GET", "/me", { cookie: eva.cookie })).res.status).toBe(404);
  });

  test("los registros no contienen las cookies de sesión", () => {
    expect(logs).not.toContain("better-auth.session_token=");
  });
});
