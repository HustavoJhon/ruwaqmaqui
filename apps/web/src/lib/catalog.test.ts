import { describe, expect, test } from "bun:test";
import { CatalogApiError, createCatalogClient } from "./catalog";

function fakeFetch(handler: (req: Request) => [number, unknown]) {
  const requests: Request[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input instanceof Request ? input : String(input), init);
    requests.push(req.clone());
    const [status, body] = handler(req);
    return Response.json(body, { status });
  }) as typeof globalThis.fetch;
  return { fetch, requests };
}

const view = { id: "p1", status: "draft" };

describe("cliente del catálogo", () => {
  test("search manda solo los filtros con valor", async () => {
    const { fetch, requests } = fakeFetch(() => [200, { products: [], page: 2, hasMore: false }]);
    const client = createCatalogClient({ baseUrl: "http://app.test", fetch });
    await client.search({ q: "manta", categoryId: "", availability: "made_to_order", page: 2 });
    const url = new URL(requests[0]!.url);
    expect(url.pathname).toBe("/api/catalog/products");
    expect([...url.searchParams].sort()).toEqual([
      ["availability", "made_to_order"],
      ["page", "2"],
      ["q", "manta"],
    ]);
    await client.search({ page: 1 });
    expect(new URL(requests[1]!.url).search).toBe("");
  });

  test("lecturas: 404 → null; 409 sin perfil → null; otros errores lanzan", async () => {
    const client = createCatalogClient({
      baseUrl: "http://app.test",
      fetch: fakeFetch((req) =>
        new URL(req.url).pathname.endsWith("/me/products")
          ? [409, {}]
          : [404, { error: "product_not_found" }],
      ).fetch,
    });
    expect(await client.getPublic("x")).toBeNull();
    expect(await client.getOwn("x")).toBeNull();
    const noProfile = createCatalogClient({
      baseUrl: "http://app.test",
      fetch: fakeFetch(() => [409, { error: "artisan_profile_required" }]).fetch,
    });
    expect(await noProfile.getOwn("x")).toBeNull();
    expect(await client.listOwn()).toBeNull();
    const failing = createCatalogClient({
      baseUrl: "http://app.test",
      fetch: fakeFetch(() => [500, {}]).fetch,
    });
    expect(failing.search()).rejects.toBeInstanceOf(CatalogApiError);
  });

  test("escrituras: resultado con el motivo del fallo", async () => {
    const answers: [number, unknown][] = [
      [201, { product: view }],
      [400, { error: "invalid_product", issues: [{ field: "name", code: "required" }] }],
      [422, { error: "product_incomplete", missing: ["images"] }],
      [409, { error: "product_state", code: "already_archived" }],
      [409, { error: "artisan_profile_required" }],
      [401, { error: "unauthorized" }],
      [413, { error: "body_too_large" }],
      [500, {}],
    ];
    let i = 0;
    const { fetch, requests } = fakeFetch(() => answers[i++]!);
    const client = createCatalogClient({ baseUrl: "http://app.test", fetch });
    const results = [];
    for (let n = 0; n < answers.length; n++) results.push(await client.create({} as never));
    expect(results.map((r) => (r.ok ? "ok" : r.failure.kind))).toEqual([
      "ok",
      "invalid",
      "incomplete",
      "state",
      "profile_required",
      "signed_out",
      "too_large",
      "unavailable",
    ]);
    expect(requests[0]!.method).toBe("POST");
  });

  test("rutas de las acciones del artesano", async () => {
    const { fetch, requests } = fakeFetch(() => [200, { product: view }]);
    const client = createCatalogClient({ baseUrl: "http://app.test", fetch });
    await client.publish("p1");
    await client.unpublish("p1");
    await client.archive("p1");
    await client.restore("p1");
    await client.reorderImages("p1", ["a", "b"]);
    await client.updateImageAlt("p1", "a", "Vista");
    await client.removeImage("p1", "a");
    await client.uploadImage("p1", new Blob([new Uint8Array([1])], { type: "image/png" }), "Vista");
    expect(requests.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      "POST /api/catalog/me/products/p1/publication",
      "DELETE /api/catalog/me/products/p1/publication",
      "POST /api/catalog/me/products/p1/archive",
      "DELETE /api/catalog/me/products/p1/archive",
      "PUT /api/catalog/me/products/p1/images/order",
      "PUT /api/catalog/me/products/p1/images/a",
      "DELETE /api/catalog/me/products/p1/images/a",
      "POST /api/catalog/me/products/p1/images",
    ]);
    const upload = await requests.at(-1)!.formData();
    expect(upload.get("altText")).toBe("Vista");
    expect(upload.get("file")).toBeInstanceOf(Blob);
  });
});
