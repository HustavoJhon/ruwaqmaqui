import { describe, expect, test } from "bun:test";
import { CraftTaxonomyApiError, createCraftTaxonomyClient } from "./craft-taxonomy";

const craft = {
  id: "01a2828e-5402-701d-adad-1e802c908a61",
  slug: "ceramica",
  name: "Cerámica",
  description: "Arcilla.",
  locale: "es",
};
const technique = { ...craft, id: "01a2828e-5402-701e-864a-60f392052019", craftId: craft.id };

/** Fetch falso que registra las URLs pedidas y responde según la ruta. */
function fakeFetch(routes: Record<string, [number, unknown]>) {
  const urls: string[] = [];
  const fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    urls.push(url.pathname);
    const [status, body] = routes[url.pathname] ?? [404, { error: "craft_not_found" }];
    return Response.json(body, { status });
  }) as typeof globalThis.fetch;
  return { fetch, urls };
}

describe("cliente de craft-taxonomy", () => {
  test("listCrafts pide /api/craft-taxonomy/crafts y devuelve los oficios", async () => {
    const { fetch, urls } = fakeFetch({ "/api/craft-taxonomy/crafts": [200, { crafts: [craft] }] });
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    expect(await client.listCrafts()).toEqual([craft]);
    expect(urls).toEqual(["/api/craft-taxonomy/crafts"]);
  });

  test("listCategories pide /api/craft-taxonomy/categories", async () => {
    const category = { ...craft, slug: "decoracion", name: "Decoración" };
    const { fetch, urls } = fakeFetch({
      "/api/craft-taxonomy/categories": [200, { categories: [category] }],
    });
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    expect(await client.listCategories()).toEqual([category]);
    expect(urls).toEqual(["/api/craft-taxonomy/categories"]);
  });

  test("getCraftWithTechniques devuelve el oficio y sus técnicas", async () => {
    const { fetch, urls } = fakeFetch({
      [`/api/craft-taxonomy/crafts/${craft.id}/techniques`]: [
        200,
        { craft, techniques: [technique] },
      ],
    });
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    expect(await client.getCraftWithTechniques(craft.id)).toEqual({
      craft,
      techniques: [technique],
    });
    expect(urls).toEqual([`/api/craft-taxonomy/crafts/${craft.id}/techniques`]);
  });

  test("un oficio inexistente (404) devuelve null", async () => {
    const { fetch } = fakeFetch({});
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    expect(await client.getCraftWithTechniques("no-existe")).toBeNull();
  });

  test("un error del servidor se propaga como CraftTaxonomyApiError con su código", async () => {
    const { fetch } = fakeFetch({
      "/api/craft-taxonomy/crafts": [500, { error: "Error interno del servidor" }],
    });
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    const error = await client.listCrafts().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CraftTaxonomyApiError);
    expect((error as CraftTaxonomyApiError).status).toBe(500);
  });

  test("listMaterials y listRegions piden sus rutas y devuelven las listas", async () => {
    const material = {
      ...craft,
      id: "01a2828e-5402-7020-8000-000000000001",
      slug: "arcilla",
      name: "Arcilla",
    };
    const region = {
      id: "01a2828e-5402-7020-8000-000000000002",
      countryCode: "PE",
      slug: "puno",
      name: "Puno",
      locale: "es",
    };
    const { fetch, urls } = fakeFetch({
      "/api/craft-taxonomy/materials": [200, { materials: [material] }],
      "/api/craft-taxonomy/regions": [200, { regions: [region] }],
    });
    const client = createCraftTaxonomyClient({ baseUrl: "http://app.test", fetch });
    expect(await client.listMaterials()).toEqual([material]);
    expect(await client.listRegions()).toEqual([region]);
    expect(urls).toEqual(["/api/craft-taxonomy/materials", "/api/craft-taxonomy/regions"]);
    const failing = createCraftTaxonomyClient({
      baseUrl: "http://app.test",
      fetch: fakeFetch({ "/api/craft-taxonomy/regions": [503, {}] }).fetch,
    });
    expect(await failing.listRegions().catch((e: unknown) => e)).toBeInstanceOf(
      CraftTaxonomyApiError,
    );
  });
});
