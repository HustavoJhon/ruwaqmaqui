import { afterAll, describe, expect, test } from "bun:test";
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import { regionTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { eq } from "drizzle-orm";
import { DrizzleCraftTaxonomyRepository } from "./DrizzleCraftTaxonomyRepository";
import { CRAFT_SEED } from "./seed-data";
import { inRollback, openTestDb, testUrl, uniqueSlug } from "./test-db";
import { buildVocabularyTerms, seedVocabulary } from "./vocabulary-seed";
import { MATERIAL_SEED, REGION_SEED } from "./vocabulary-seed-data";

describe("semilla de materiales y regiones", () => {
  test("todos los términos cumplen el dominio", () => {
    const { materials, regions } = buildVocabularyTerms();
    expect(materials).toHaveLength(MATERIAL_SEED.length);
    expect(regions).toHaveLength(REGION_SEED.length);
  });

  test("las 25 regiones de primer nivel del Perú, con slugs únicos", () => {
    expect(REGION_SEED).toHaveLength(25);
    expect(new Set(REGION_SEED.map((r) => r.countryCode))).toEqual(new Set(["PE"]));
    expect(new Set(REGION_SEED.map((r) => r.slug)).size).toBe(25);
    expect(REGION_SEED.map((r) => r.name)).toContain("Callao");
  });

  test("IDs UUIDv7 únicos, sin repetir los de oficios y técnicas", () => {
    const ids = [...MATERIAL_SEED, ...REGION_SEED].map((t) => t.id);
    const taxonomyIds = new Set(
      CRAFT_SEED.flatMap((c) => [c.id, ...c.techniques.map((t) => t.id)]),
    );
    for (const id of ids) {
      expect(id).toMatch(UUID_V7_PATTERN);
      expect(taxonomyIds.has(id)).toBe(false);
    }
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(MATERIAL_SEED.map((m) => m.slug)).size).toBe(MATERIAL_SEED.length);
  });
});

describe.skipIf(!testUrl)("seedVocabulary y lecturas (PostgreSQL)", () => {
  const { db, close } = testUrl ? openTestDb() : { db: undefined!, close: async () => {} };
  afterAll(() => close());

  const custom = () => ({
    materials: [
      { id: generateId(), slug: uniqueSlug("t-plata"), name: "Plata de prueba", description: "" },
    ],
    regions: [
      { id: generateId(), countryCode: "PE", slug: uniqueSlug("t-cusco"), name: "Cusco de prueba" },
    ],
  });

  test("es idempotente y no reactiva términos retirados", async () => {
    const seed = custom();
    const r = await inRollback(db, async (tx) => {
      const first = await seedVocabulary(tx, seed);
      const second = await seedVocabulary(tx, seed);
      await tx
        .update(regionTerms)
        .set({ deletedAt: new Date() })
        .where(eq(regionTerms.id, seed.regions[0]!.id));
      const third = await seedVocabulary(tx, seed);
      const repo = new DrizzleCraftTaxonomyRepository(tx);
      return {
        first,
        second: second.written,
        third: third.written,
        material: (await repo.listMaterials()).some((m) => m.id === seed.materials[0]!.id),
        region: (await repo.listRegions()).some((r) => r.id === seed.regions[0]!.id),
      };
    });
    expect(r).toEqual({
      first: { materials: 1, regions: 1, written: 2 },
      second: 0,
      third: 0,
      material: true,
      region: false,
    });
  });

  test("la semilla real se carga completa", async () => {
    const r = await inRollback(db, async (tx) => {
      await seedVocabulary(tx);
      const repo = new DrizzleCraftTaxonomyRepository(tx);
      return {
        materials: (await repo.listMaterials()).length,
        regions: (await repo.listRegions()).length,
      };
    });
    expect(r.materials).toBeGreaterThanOrEqual(MATERIAL_SEED.length);
    expect(r.regions).toBeGreaterThanOrEqual(REGION_SEED.length);
  });

  test("una región repetida en el mismo país viola la restricción única", async () => {
    const seed = custom();
    const code = await inRollback(db, async (tx) => {
      await seedVocabulary(tx, seed);
      return tx
        .transaction((t) =>
          t.insert(regionTerms).values({ ...seed.regions[0]!, id: generateId(), locale: "es" }),
        )
        .then(
          () => null,
          (e: { cause?: { code?: string } }) => e.cause?.code,
        );
    });
    expect(code).toBe("23505");
  });
});
