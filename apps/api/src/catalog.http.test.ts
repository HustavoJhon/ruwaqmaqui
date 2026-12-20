// EPIC-08: catálogo por HTTP real contra apps/api (proceso propio), Better Auth, PostgreSQL y fotos en disco.
//
// - Cuentas reales con su cookie de sesión; la verificación de email (sin proveedor de correo) se marca en la
//   base para poder publicar el perfil del artesano.
// - Las fotos van a un directorio temporal (MEDIA_STORAGE_DIR) que se borra al terminar, igual que los
//   usuarios (y por cascada sus perfiles, productos e imágenes). Se omite sin TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { makePng } from "@ruwaqmaqui/catalog/testing/images";
import { createTestSql, testDatabaseUrl } from "@ruwaqmaqui/db/testing";

setDefaultTimeout(30_000);

const url = testDatabaseUrl();
const root = path.join(import.meta.dir, "../../..");

describe.skipIf(!url)("catálogo por HTTP sobre PostgreSQL", () => {
  const prefix = `cat-${crypto.randomUUID().slice(0, 8)}`;
  let sql: ReturnType<typeof createTestSql>;
  let proc: Bun.Subprocess<"ignore", "pipe", "pipe"> | undefined;
  let logs = "";
  let base = "";
  let media = "";
  const terms: Record<string, string> = {};

  beforeAll(async () => {
    sql = createTestSql();
    media = await mkdtemp(path.join(tmpdir(), "ruwaqmaqui-media-"));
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
    terms.torno = await pick("technique_terms", "torno");
    terms.arcilla = await pick("material_terms", "arcilla");
    terms.puno = await pick("region_terms", "puno");
    terms.vajilla = await pick("category_terms", "vajilla-y-cocina");
    terms.decoracion = await pick("category_terms", "decoracion");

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
        MEDIA_STORAGE_DIR: media,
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
    await rm(media, { recursive: true, force: true });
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
    return { cookie: cookie ?? "", id: ((await res.json()) as { user: { id: string } }).user.id };
  }

  async function call(
    method: string,
    route: string,
    opts: { cookie?: string; body?: unknown; form?: FormData } = {},
  ) {
    const headers: Record<string, string> = { origin: base };
    if (opts.cookie) headers.cookie = opts.cookie;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(`${base}${route}`, {
      method,
      headers,
      body: opts.form ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)),
    });
    return { res, json: (await res.json().catch(() => null)) as any };
  }

  /** Cuenta con perfil de artesano; publicado si se pide (verificando el email en la base). */
  async function artisan(tag: string, publish: boolean) {
    const account = await signUp(tag);
    const profile = await call("POST", "/api/artisan-profiles/me", {
      cookie: account.cookie,
      body: {
        displayName: `Taller ${tag}`,
        bio: "Modelamos cerámica vidriada en familia desde hace tres generaciones.",
        locale: "es",
        craftId: terms.ceramica,
        regionId: terms.puno,
        locality: "Pucará",
      },
    });
    expect(profile.res.status).toBe(201);
    if (publish) {
      await sql`update users set email_verified = true where id = ${account.id}`;
      expect(
        (await call("POST", "/api/artisan-profiles/me/publication", { cookie: account.cookie }))
          .json.profile.status,
      ).toBe("published");
    }
    return { ...account, profileId: profile.json.profile.id as string };
  }

  const product = (overrides: Record<string, unknown> = {}) => ({
    name: `Cántaro ${prefix}`,
    description: "Cántaro vidriado modelado a mano con arcilla de Pucará.",
    story: "Lo hacemos para las fiestas del pueblo.",
    locale: "es",
    categoryId: terms.vajilla,
    craftId: terms.ceramica,
    techniqueIds: [terms.torno],
    materialIds: [terms.arcilla],
    regionId: terms.puno,
    locality: "Pucará",
    price: { amount: 18050, currency: "PEN" },
    availability: "ready_to_ship",
    stock: 3,
    ...overrides,
  });

  const upload = (cookie: string, productId: string, bytes: Uint8Array = makePng(640, 480)) => {
    const form = new FormData();
    form.set(
      "file",
      new File([bytes as Uint8Array<ArrayBuffer>], "foto.png", { type: "image/png" }),
    );
    form.set("altText", "Cántaro visto de frente");
    return call("POST", `/api/catalog/me/products/${productId}/images`, { cookie, form });
  };

  test("ciclo completo: borrador, foto en disco, publicar, catálogo, detalle, archivar", async () => {
    const rosa = await artisan("rosa", true);
    const created = await call("POST", "/api/catalog/me/products", {
      cookie: rosa.cookie,
      body: product(),
    });
    expect(created.res.status).toBe(201);
    const id = created.json.product.id as string;
    expect(created.json.product.missingForPublication).toEqual(["images"]);

    const withImage = await upload(rosa.cookie, id);
    expect(withImage.res.status).toBe(201);
    const image = withImage.json.product.display.images[0];
    expect(image).toMatchObject({ width: 640, height: 480 });
    expect(await readdir(path.join(media, "products", id))).toHaveLength(1);

    // Un borrador no es público.
    expect((await call("GET", `/api/catalog/products/${id}`)).res.status).toBe(404);

    const published = await call("POST", `/api/catalog/me/products/${id}/publication`, {
      cookie: rosa.cookie,
    });
    expect(published.json.product.status).toBe("published");

    const [row] =
      await sql`select status, price_amount, price_currency, search_text, artisan_profile_id
      from products where id = ${id}`;
    expect(row).toMatchObject({
      status: "published",
      price_currency: "PEN",
      artisan_profile_id: rosa.profileId,
    });
    expect(Number(row?.price_amount)).toBe(18050);
    expect(row?.search_text).toContain("cantaro");

    const detail = await call("GET", `/api/catalog/products/${id}`);
    expect(detail.json.product).toMatchObject({
      name: `Cántaro ${prefix}`,
      price: { amount: 18050, currency: "PEN" },
      category: { name: "Vajilla y cocina" },
      artisan: { id: rosa.profileId, displayName: "Taller rosa" },
    });
    expect(JSON.stringify(detail.json)).not.toContain(rosa.id);

    const img = await fetch(`${base}${image.url}`);
    expect([img.status, img.headers.get("content-type")]).toEqual([200, "image/png"]);

    const search = await call(
      "GET",
      `/api/catalog/products?q=${prefix.toUpperCase()}&categoryId=${terms.vajilla}`,
    );
    expect(search.json.products.map((p: { id: string }) => p.id)).toEqual([id]);
    const other = await call(
      "GET",
      `/api/catalog/products?q=${prefix}&categoryId=${terms.decoracion}`,
    );
    expect(other.json.products).toEqual([]);
    const byArtisan = await call("GET", `/api/catalog/products?artisanId=${rosa.profileId}`);
    expect(byArtisan.json.products).toHaveLength(1);

    // Si el artesano retira su perfil, sus productos dejan de verse.
    await call("DELETE", "/api/artisan-profiles/me/publication", { cookie: rosa.cookie });
    expect((await call("GET", `/api/catalog/products/${id}`)).res.status).toBe(404);
    await call("POST", "/api/artisan-profiles/me/publication", { cookie: rosa.cookie });
    expect((await call("GET", `/api/catalog/products/${id}`)).res.status).toBe(200);

    const archived = await call("POST", `/api/catalog/me/products/${id}/archive`, {
      cookie: rosa.cookie,
    });
    expect(archived.json.product.status).toBe("archived");
    expect((await call("GET", `/api/catalog/products/${id}`)).res.status).toBe(404);
    expect((await call("GET", `/api/catalog/products?q=${prefix}`)).json.products).toEqual([]);

    // Quitar la foto borra el archivo.
    await call("DELETE", `/api/catalog/me/products/${id}/images/${image.id}`, {
      cookie: rosa.cookie,
    });
    expect(await readdir(path.join(media, "products", id))).toEqual([]);
  });

  test("permisos: sin sesión 401, sin perfil 409, producto ajeno 404, perfil sin publicar no publica", async () => {
    const ana = await artisan("ana", true);
    const juan = await artisan("juan", false);
    const nobody = await signUp("nadie");

    expect((await call("GET", "/api/catalog/me/products")).res.status).toBe(401);
    const noProfile = await call("POST", "/api/catalog/me/products", {
      cookie: nobody.cookie,
      body: product(),
    });
    expect([noProfile.res.status, noProfile.json.error]).toEqual([409, "artisan_profile_required"]);

    const anas = (
      await call("POST", "/api/catalog/me/products", { cookie: ana.cookie, body: product() })
    ).json.product;
    for (const [method, route] of [
      ["GET", `/api/catalog/me/products/${anas.id}`],
      ["PUT", `/api/catalog/me/products/${anas.id}`],
      ["POST", `/api/catalog/me/products/${anas.id}/publication`],
      ["POST", `/api/catalog/me/products/${anas.id}/archive`],
    ] as const) {
      const r = await call(method, route, {
        cookie: juan.cookie,
        body: method === "PUT" ? product({ name: "Robado" }) : undefined,
      });
      expect([route, r.res.status]).toEqual([route, 404]);
    }
    expect((await upload(juan.cookie, anas.id)).res.status).toBe(404);
    const [row] = await sql`select name, artisan_profile_id from products where id = ${anas.id}`;
    expect(row).toMatchObject({ name: `Cántaro ${prefix}`, artisan_profile_id: ana.profileId });

    const juans = (
      await call("POST", "/api/catalog/me/products", { cookie: juan.cookie, body: product() })
    ).json.product;
    await upload(juan.cookie, juans.id);
    const blocked = await call("POST", `/api/catalog/me/products/${juans.id}/publication`, {
      cookie: juan.cookie,
    });
    expect([blocked.res.status, blocked.json]).toEqual([
      422,
      { error: "product_incomplete", missing: ["artisanProfile"] },
    ]);

    const notImage = await upload(
      ana.cookie,
      anas.id,
      new TextEncoder().encode("GIF89a no es admitido"),
    );
    expect([notImage.res.status, notImage.json.issues]).toEqual([
      400,
      [{ field: "images", code: "invalid" }],
    ]);
  });

  test("CORS: la web de confianza puede usar PUT y DELETE; otro origen no", async () => {
    const preflight = (origin: string, method: string) =>
      fetch(`${base}/api/catalog/me/products/x`, {
        method: "OPTIONS",
        headers: { origin, "access-control-request-method": method },
      });
    const ok = await preflight(base, "DELETE");
    expect(ok.headers.get("access-control-allow-methods")).toContain("DELETE");
    expect((await preflight("https://evil.example", "PUT")).status).toBe(403);
  });
});
