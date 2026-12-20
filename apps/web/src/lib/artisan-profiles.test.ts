import { describe, expect, test } from "bun:test";
import { createArtisanProfilesClient, ProfileApiError } from "./artisan-profiles";

const profile = { id: "01a2828e-5402-701d-adad-1e802c908a61", status: "draft" };
const content = {
  displayName: "Rosa",
  workshopName: null,
  bio: "",
  story: "",
  locale: "es",
  craftId: null,
  techniqueIds: [],
  materialIds: [],
  regionId: null,
  locality: "",
  community: "",
};

/** Fetch falso: responde según "MÉTODO /ruta" y registra las peticiones. */
function fakeFetch(routes: Record<string, [number, unknown]>) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(String(input), init);
    const path = new URL(request.url).pathname;
    const text = await request.text();
    calls.push({ method: request.method, path, body: text ? JSON.parse(text) : undefined });
    const route = routes[`${request.method} ${path}`];
    if (!route) throw new TypeError("network down");
    return Response.json(route[1], { status: route[0] });
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

const clientFor = (routes: Record<string, [number, unknown]>) => {
  const fake = fakeFetch(routes);
  return {
    client: createArtisanProfilesClient({ baseUrl: "http://app.test", fetch: fake.fetch }),
    ...fake,
  };
};

describe("cliente de perfiles", () => {
  test("getOwn: perfil, null si no hay, ProfileApiError si no hay sesión", async () => {
    expect(
      await clientFor({ "GET /api/artisan-profiles/me": [200, { profile }] }).client.getOwn(),
    ).toEqual(profile as never);
    expect(
      await clientFor({
        "GET /api/artisan-profiles/me": [404, { error: "profile_not_found" }],
      }).client.getOwn(),
    ).toBeNull();
    const error = await clientFor({
      "GET /api/artisan-profiles/me": [401, { error: "unauthorized" }],
    })
      .client.getOwn()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ProfileApiError);
    expect((error as ProfileApiError).status).toBe(401);
  });

  test("create envía el contenido como JSON por POST /me", async () => {
    const { client, calls } = clientFor({ "POST /api/artisan-profiles/me": [201, { profile }] });
    expect(await client.create(content)).toEqual({ ok: true, profile: profile as never });
    expect(calls).toEqual([{ method: "POST", path: "/api/artisan-profiles/me", body: content }]);
  });

  test.each([
    [
      400,
      { error: "invalid_profile", issues: [{ field: "bio", code: "too_long", limit: 600 }] },
      { kind: "invalid", issues: [{ field: "bio", code: "too_long", limit: 600 }] },
    ],
    [
      422,
      { error: "profile_incomplete", missing: ["bio"] },
      { kind: "incomplete", missing: ["bio"] },
    ],
    [409, { error: "profile_exists" }, { kind: "exists" }],
    [409, { error: "profile_not_published" }, { kind: "not_published" }],
    [404, { error: "profile_not_found" }, { kind: "not_found" }],
    [401, { error: "unauthorized" }, { kind: "signed_out" }],
    [400, { error: "invalid_body" }, { kind: "unavailable" }],
    [500, { error: "Error interno del servidor" }, { kind: "unavailable" }],
  ])("una respuesta %i %j se traduce a un fallo", async (status, body, failure) => {
    const { client } = clientFor({ "PUT /api/artisan-profiles/me": [status, body] });
    expect(await client.update(content)).toEqual({ ok: false, failure } as never);
  });

  test("un fallo de red en una escritura es 'unavailable', no una excepción", async () => {
    expect(await clientFor({}).client.requestPublication()).toEqual({
      ok: false,
      failure: { kind: "unavailable" },
    });
  });

  test("publicar y despublicar usan POST y DELETE /me/publication", async () => {
    const { client, calls } = clientFor({
      "POST /api/artisan-profiles/me/publication": [200, { profile }],
      "DELETE /api/artisan-profiles/me/publication": [200, { profile }],
    });
    await client.requestPublication();
    await client.unpublish();
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      "POST /api/artisan-profiles/me/publication",
      "DELETE /api/artisan-profiles/me/publication",
    ]);
  });

  test("listPublic envía solo los filtros presentes", async () => {
    const urls: string[] = [];
    const client = createArtisanProfilesClient({
      baseUrl: "http://app.test",
      fetch: (async (input: RequestInfo | URL) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        urls.push(url.pathname + url.search);
        return Response.json({ profiles: [] });
      }) as typeof fetch,
    });
    await client.listPublic();
    await client.listPublic({ craftId: "c1", regionId: "" });
    await client.listPublic({ craftId: "c1", regionId: "r1" });
    expect(urls).toEqual([
      "/api/artisan-profiles/profiles",
      "/api/artisan-profiles/profiles?craftId=c1",
      "/api/artisan-profiles/profiles?craftId=c1&regionId=r1",
    ]);
  });

  test("lecturas públicas: directorio y perfil (null si no es público)", async () => {
    const { client } = clientFor({
      "GET /api/artisan-profiles/profiles": [200, { profiles: [profile] }],
      [`GET /api/artisan-profiles/profiles/${profile.id}`]: [200, { profile }],
      "GET /api/artisan-profiles/profiles/otro": [404, { error: "profile_not_found" }],
    });
    expect(await client.listPublic()).toEqual([profile] as never);
    expect(await client.getPublic(profile.id)).toEqual(profile as never);
    expect(await client.getPublic("otro")).toBeNull();
  });
});
