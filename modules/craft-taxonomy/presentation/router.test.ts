import { describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import type { CraftTermView, TechniqueTermView } from "../application/queries";
import { CACHE_CONTROL, createCraftTaxonomyRouter } from "./router";

const ceramica: CraftTermView = {
  id: generateId(),
  slug: "ceramica",
  name: "Cerámica",
  description: "Arcilla.",
  locale: "es",
};
const torno: TechniqueTermView = {
  id: generateId(),
  craftId: ceramica.id,
  slug: "torno",
  name: "Torno",
  description: "",
  locale: "es",
};

const router = createCraftTaxonomyRouter({
  listCrafts: async () => [ceramica],
  getCraftTerm: async (id) => (id === ceramica.id ? ceramica : null),
  listTechniquesByCraft: async (id) => (id === ceramica.id ? [torno] : []),
  listMaterials: async () => [{ ...ceramica, id: generateId(), slug: "arcilla", name: "Arcilla" }],
  listCategories: async () => [{ ...ceramica, id: generateId(), slug: "vajilla", name: "Vajilla" }],
  listRegions: async () => [
    { id: generateId(), countryCode: "PE", slug: "cusco", name: "Cusco", locale: "es" },
  ],
});

const get = (path: string) => router.request(path);

describe("router de craft-taxonomy", () => {
  test("GET /crafts: 200 sin autenticación, con los oficios y cacheable", async () => {
    const res = await get("/crafts");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(CACHE_CONTROL);
    expect(await res.json()).toEqual({ crafts: [ceramica] });
  });

  test("GET /crafts/:id: 200 con el oficio", async () => {
    const res = await get(`/crafts/${ceramica.id}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ craft: ceramica });
  });

  test("GET /crafts/:id/techniques: 200 con el oficio y sus técnicas", async () => {
    const res = await get(`/crafts/${ceramica.id}/techniques`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ craft: ceramica, techniques: [torno] });
  });

  for (const path of [
    `/crafts/${generateId()}`,
    `/crafts/${generateId()}/techniques`,
    "/crafts/no-es-un-id",
  ]) {
    test(`GET ${path.replace(/[0-9a-f-]{36}/, ":inexistente")}: 404 sin caché`, async () => {
      const res = await get(path);
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBeNull();
      expect(await res.json()).toEqual({ error: "craft_not_found" });
    });
  }

  test("no acepta escrituras: POST /crafts responde 404", async () => {
    const res = await router.request("/crafts", { method: "POST", body: "{}" });
    expect(res.status).toBe(404);
  });

  test("GET /materials y GET /regions: 200 y cacheables", async () => {
    for (const [path, key] of [
      ["/materials", "materials"],
      ["/categories", "categories"],
      ["/regions", "regions"],
    ] as const) {
      const res = await get(path);
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe(CACHE_CONTROL);
      const body = (await res.json()) as Record<string, unknown[]>;
      expect(body[key]).toHaveLength(1);
    }
  });
});
