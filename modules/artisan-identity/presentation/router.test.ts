import { beforeEach, describe, expect, test } from "bun:test";
import { makeProfiles } from "../application/profiles";
import { emptyContent, fakeTaxonomy, InMemoryProfileRepository } from "../application/testing";
import { parseProfileInput } from "./input";
import { createArtisanProfilesRouter, MAX_BODY_BYTES, PUBLIC_CACHE_CONTROL } from "./router";

// Cuentas de prueba: la cabecera x-test-account simula la sesión que resuelve apps/api.
const ACCOUNTS = {
  rosa: { id: "acc-rosa", emailVerified: false },
  "rosa-verified": { id: "acc-rosa", emailVerified: true },
  juan: { id: "acc-juan", emailVerified: true },
} as const;

let tax: ReturnType<typeof fakeTaxonomy>;
let router: ReturnType<typeof createArtisanProfilesRouter>;

beforeEach(() => {
  tax = fakeTaxonomy();
  const profiles = makeProfiles({
    repository: new InMemoryProfileRepository(),
    taxonomy: tax.reader,
    clock: { now: () => new Date() },
  });
  router = createArtisanProfilesRouter({
    profiles,
    resolveAccount: async (req) =>
      ACCOUNTS[req.headers.get("x-test-account") as keyof typeof ACCOUNTS] ?? null,
  });
});

const call = async (
  method: string,
  path: string,
  options: { as?: keyof typeof ACCOUNTS; body?: unknown; raw?: string; type?: string } = {},
) => {
  const headers: Record<string, string> = {};
  if (options.as) headers["x-test-account"] = options.as;
  if (options.body !== undefined || options.raw !== undefined)
    headers["content-type"] = options.type ?? "application/json";
  const res = await router.request(path, {
    method,
    headers,
    body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
  return { res, json: (await res.json().catch(() => null)) as any };
};

const complete = () =>
  emptyContent({
    bio: "Modelo cerámica en Pucará con técnicas de mi abuela.",
    craftId: tax.terms.ceramica.id,
    techniqueIds: [tax.terms.torno.id],
    regionId: tax.terms.puno.id,
  });

describe("rutas del dueño", () => {
  test("sin sesión: 401 en todas, sin caché", async () => {
    for (const [method, path] of [
      ["GET", "/me"],
      ["POST", "/me"],
      ["PUT", "/me"],
      ["POST", "/me/publication"],
      ["DELETE", "/me/publication"],
    ]) {
      const { res, json } = await call(method!, path!, { body: emptyContent() });
      expect(res.status).toBe(401);
      expect(json).toEqual({ error: "unauthorized" });
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  test("crear, leer, editar: 201, 200 y no-store", async () => {
    expect((await call("GET", "/me", { as: "rosa" })).res.status).toBe(404);
    const created = await call("POST", "/me", { as: "rosa", body: complete() });
    expect(created.res.status).toBe(201);
    expect(created.json.profile.status).toBe("draft");
    expect(created.res.headers.get("cache-control")).toBe("no-store");
    const again = await call("POST", "/me", { as: "rosa", body: complete() });
    expect(again.res.status).toBe(409);
    expect(again.json).toEqual({ error: "profile_exists" });
    const edited = await call("PUT", "/me", {
      as: "rosa",
      body: { ...complete(), story: "Historia." },
    });
    expect(edited.res.status).toBe(200);
    expect(edited.json.profile.content.story).toBe("Historia.");
    expect((await call("GET", "/me", { as: "rosa" })).json.profile.id).toBe(
      created.json.profile.id,
    );
  });

  test("datos inválidos: 400 con los problemas por campo", async () => {
    const { res, json } = await call("POST", "/me", {
      as: "rosa",
      body: { ...emptyContent(), displayName: "", regionId: "no-es-un-id" },
    });
    expect(res.status).toBe(400);
    expect(json).toEqual({
      error: "invalid_profile",
      issues: [
        { field: "displayName", code: "required" },
        { field: "regionId", code: "invalid" },
      ],
    });
  });

  test("cuerpo con forma incorrecta, sin JSON o demasiado grande: 400/413", async () => {
    expect((await call("POST", "/me", { as: "rosa", body: { displayName: 42 } })).json).toEqual({
      error: "invalid_body",
    });
    expect((await call("POST", "/me", { as: "rosa", raw: "{no json" })).res.status).toBe(400);
    const form = await call("POST", "/me", {
      as: "rosa",
      raw: "displayName=x",
      type: "application/x-www-form-urlencoded",
    });
    expect(form.res.status).toBe(400);
    const big = await call("POST", "/me", {
      as: "rosa",
      body: { ...emptyContent(), story: "x".repeat(MAX_BODY_BYTES) },
    });
    expect(big.res.status).toBe(413);
  });

  test("publicar sin verificar → pendiente; verificado → publicado; despublicar → borrador", async () => {
    await call("POST", "/me", { as: "rosa", body: complete() });
    const pending = await call("POST", "/me/publication", { as: "rosa" });
    expect(pending.json.profile.status).toBe("pending_verification");
    const published = await call("POST", "/me/publication", { as: "rosa-verified" });
    expect(published.json.profile.status).toBe("published");
    const draft = await call("DELETE", "/me/publication", { as: "rosa-verified" });
    expect(draft.json.profile.status).toBe("draft");
    const again = await call("DELETE", "/me/publication", { as: "rosa-verified" });
    expect(again.res.status).toBe(409);
    expect(again.json).toEqual({ error: "profile_not_published" });
  });

  test("publicar un perfil incompleto: 422 con lo que falta", async () => {
    await call("POST", "/me", { as: "juan", body: emptyContent() });
    const { res, json } = await call("POST", "/me/publication", { as: "juan" });
    expect(res.status).toBe(422);
    expect(json).toEqual({ error: "profile_incomplete", missing: ["bio", "craftId", "regionId"] });
  });

  test("otra cuenta no ve ni modifica el perfil ajeno", async () => {
    await call("POST", "/me", { as: "rosa", body: complete() });
    expect((await call("GET", "/me", { as: "juan" })).res.status).toBe(404);
    expect((await call("PUT", "/me", { as: "juan", body: complete() })).res.status).toBe(404);
    expect((await call("POST", "/me/publication", { as: "juan" })).res.status).toBe(404);
    expect((await call("GET", "/me", { as: "rosa" })).json.profile.status).toBe("draft");
  });
});

describe("rutas públicas", () => {
  test("un borrador o pendiente no es público; publicado sí, cacheable y sin datos de la cuenta", async () => {
    const { json } = await call("POST", "/me", { as: "rosa", body: complete() });
    const id = json.profile.id;
    expect((await call("GET", `/profiles/${id}`)).res.status).toBe(404);
    await call("POST", "/me/publication", { as: "rosa" });
    expect((await call("GET", `/profiles/${id}`)).res.status).toBe(404);
    expect((await call("GET", "/profiles")).json.profiles).toEqual([]);

    await call("POST", "/me/publication", { as: "rosa-verified" });
    const pub = await call("GET", `/profiles/${id}`);
    expect(pub.res.status).toBe(200);
    expect(pub.res.headers.get("cache-control")).toBe(PUBLIC_CACHE_CONTROL);
    expect(pub.json.profile.craft.name).toBe("Cerámica");
    expect(JSON.stringify(pub.json)).not.toContain("acc-rosa");
    expect(JSON.stringify(pub.json)).not.toContain("status");
    const list = await call("GET", "/profiles");
    expect(list.json.profiles.map((p: { id: string }) => p.id)).toEqual([id]);
  });

  test("las lecturas públicas se revalidan: ETag y 304, y reflejan los cambios al momento", async () => {
    await call("POST", "/me", { as: "juan", body: complete() });
    await call("POST", "/me/publication", { as: "juan" });
    const first = await router.request("/profiles");
    const tag = first.headers.get("etag");
    expect(tag).toBeTruthy();
    const again = await router.request("/profiles", { headers: { "if-none-match": tag! } });
    expect(again.status).toBe(304);
    await call("PUT", "/me", { as: "juan", body: { ...complete(), displayName: "Juan Mamani" } });
    const changed = await router.request("/profiles", { headers: { "if-none-match": tag! } });
    expect(changed.status).toBe(200);
    expect(JSON.stringify(await changed.json())).toContain("Juan Mamani");
  });

  test("el directorio acepta ?craftId y ?regionId", async () => {
    await call("POST", "/me", { as: "juan", body: complete() });
    await call("POST", "/me/publication", { as: "juan" });
    const count = async (query: string) =>
      (await call("GET", `/profiles${query}`)).json.profiles.length as number;
    expect(await count(`?craftId=${tax.terms.ceramica.id}`)).toBe(1);
    expect(await count(`?craftId=${tax.terms.textileria.id}`)).toBe(0);
    expect(await count(`?regionId=${tax.terms.puno.id}&craftId=`)).toBe(1);
    expect(await count("?regionId=x")).toBe(0);
  });

  test("un ID inexistente o mal formado: 404", async () => {
    expect((await call("GET", "/profiles/no-es-un-id")).json).toEqual({
      error: "profile_not_found",
    });
  });
});

describe("parseProfileInput", () => {
  test("rellena opcionales y normaliza vacíos a null", () => {
    expect(parseProfileInput({ displayName: "Rosa", craftId: "", workshopName: null })).toEqual(
      emptyContent({ displayName: "Rosa" }),
    );
  });

  test.each([
    ["no es un objeto", []],
    ["sin nombre", {}],
    ["bio no textual", { displayName: "x", bio: 1 }],
    ["lista con números", { displayName: "x", materialIds: [1] }],
    ["lista enorme", { displayName: "x", techniqueIds: Array(101).fill("a") }],
    ["oficio no textual", { displayName: "x", craftId: {} }],
  ])("rechaza %s", (_, value) => {
    expect(parseProfileInput(value)).toBeNull();
  });
});
