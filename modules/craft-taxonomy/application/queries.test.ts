import { describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { CategoryTerm, CraftTerm, MaterialTerm, RegionTerm, TechniqueTerm } from "../domain/terms";
import type { CraftTaxonomyReader } from "./ports";
import {
  makeGetCraftTerm,
  makeListCrafts,
  makeListCategories,
  makeListMaterials,
  makeListRegions,
  makeListTechniquesByCraft,
} from "./queries";

const craft = (name: string, slug: string) =>
  CraftTerm.create({ slug, name, description: `${name}.`, locale: "es" });

const ceramica = craft("Cerámica", "ceramica");
const textileria = craft("Textilería", "textileria");
const arte = craft("Arte popular", "arte-popular");
const technique = (craftId: string, name: string, slug: string) =>
  TechniqueTerm.create({ craftId, slug, name, description: "", locale: "es" });
const torno = technique(ceramica.id, "Torno", "torno");
const paleteado = technique(ceramica.id, "Paleteado", "paleteado");
const telar = technique(textileria.id, "Telar de cintura", "telar-de-cintura");
const material = (name: string, slug: string) =>
  MaterialTerm.create({ slug, name, description: "", locale: "es" });
const region = (countryCode: string, name: string, slug: string) =>
  RegionTerm.create({ countryCode, slug, name, locale: "es" });

/** Lector en memoria que registra las consultas, para comprobar cuándo no se toca la base. */
function fakeReader() {
  const calls: string[] = [];
  const reader: CraftTaxonomyReader = {
    listCrafts: async () => (calls.push("listCrafts"), [textileria, ceramica, arte]),
    getCraft: async (id) => (
      calls.push(`getCraft:${id}`),
      [ceramica, textileria, arte].find((c) => c.id === id) ?? null
    ),
    listTechniquesByCraft: async (id) => (
      calls.push(`techniques:${id}`),
      [torno, telar, paleteado].filter((t) => t.craftId === id)
    ),
    listMaterials: async () => [material("Plata", "plata"), material("Arcilla", "arcilla")],
    listCategories: async () => [
      CategoryTerm.create({ slug: "vajilla", name: "Vajilla", description: "", locale: "es" }),
      CategoryTerm.create({
        slug: "accesorios",
        name: "Accesorios",
        description: "",
        locale: "es",
      }),
    ],
    listRegions: async () => [
      region("PE", "Puno", "puno"),
      region("BO", "La Paz", "la-paz"),
      region("PE", "Áncash", "ancash"),
    ],
  };
  return { reader, calls };
}

describe("listCrafts", () => {
  test("devuelve vistas planas ordenadas por nombre según el idioma (Á/É no van al final)", async () => {
    const { reader } = fakeReader();
    const result = await makeListCrafts({ reader })();
    expect(result.map((c) => c.name)).toEqual(["Arte popular", "Cerámica", "Textilería"]);
    expect(result[1]).toEqual({
      id: ceramica.id,
      slug: "ceramica",
      name: "Cerámica",
      description: "Cerámica.",
      locale: "es",
    });
  });
});

describe("getCraftTerm", () => {
  test("devuelve el oficio por ID", async () => {
    const { reader } = fakeReader();
    expect((await makeGetCraftTerm({ reader })(textileria.id))?.slug).toBe("textileria");
  });

  test("un UUIDv7 inexistente devuelve null", async () => {
    const { reader } = fakeReader();
    expect(await makeGetCraftTerm({ reader })(generateId())).toBeNull();
  });

  test("un ID inválido devuelve null sin consultar el repositorio", async () => {
    const { reader, calls } = fakeReader();
    for (const id of ["ceramica", "", "1 or 1=1", "0190f3a4-5b6c-4d8e-9f01-23456789abcd"]) {
      expect(await makeGetCraftTerm({ reader })(id)).toBeNull();
    }
    expect(calls).toEqual([]);
  });
});

describe("listTechniquesByCraft", () => {
  test("solo devuelve las técnicas de ese oficio, ordenadas y con su craftId", async () => {
    const { reader } = fakeReader();
    const result = await makeListTechniquesByCraft({ reader })(ceramica.id);
    expect(result.map((t) => t.name)).toEqual(["Paleteado", "Torno"]);
    expect(result.every((t) => t.craftId === ceramica.id)).toBe(true);
  });

  test("un oficio sin técnicas devuelve una lista vacía", async () => {
    const { reader } = fakeReader();
    expect(await makeListTechniquesByCraft({ reader })(arte.id)).toEqual([]);
  });

  test("un ID inválido devuelve [] sin consultar el repositorio", async () => {
    const { reader, calls } = fakeReader();
    expect(await makeListTechniquesByCraft({ reader })("textileria")).toEqual([]);
    expect(calls).toEqual([]);
  });
});

describe("listMaterials y listRegions", () => {
  test("materiales en orden alfabético", async () => {
    const { reader } = fakeReader();
    expect((await makeListMaterials({ reader })()).map((m) => m.name)).toEqual([
      "Arcilla",
      "Plata",
    ]);
  });

  test("categorías en orden alfabético", async () => {
    const { reader } = fakeReader();
    expect((await makeListCategories({ reader })()).map((c) => c.name)).toEqual([
      "Accesorios",
      "Vajilla",
    ]);
  });

  test("regiones agrupadas por país y en orden alfabético según el idioma", async () => {
    const { reader } = fakeReader();
    const regions = await makeListRegions({ reader })();
    expect(regions.map((r) => `${r.countryCode}:${r.name}`)).toEqual([
      "BO:La Paz",
      "PE:Áncash",
      "PE:Puno",
    ]);
    expect(Object.keys(regions[0] ?? {}).sort()).toEqual(
      ["countryCode", "id", "locale", "name", "slug"].sort(),
    );
  });
});
