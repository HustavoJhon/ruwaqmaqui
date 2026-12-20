import { afterAll, describe, expect, test } from "bun:test";
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import { categoryTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { eq } from "drizzle-orm";
import { buildCategoryTerms, seedCategories } from "./category-seed";
import { CATEGORY_SEED } from "./category-seed-data";
import { DrizzleCraftTaxonomyRepository } from "./DrizzleCraftTaxonomyRepository";
import { inRollback, openTestDb, testUrl, uniqueSlug } from "./test-db";

describe("semilla de categorías", () => {
  test("es válida para el dominio, con IDs UUIDv7 y slugs únicos", () => {
    expect(buildCategoryTerms()).toHaveLength(CATEGORY_SEED.length);
    expect(CATEGORY_SEED.every((c) => UUID_V7_PATTERN.test(c.id))).toBe(true);
    expect(new Set(CATEGORY_SEED.map((c) => c.id)).size).toBe(CATEGORY_SEED.length);
    expect(new Set(CATEGORY_SEED.map((c) => c.slug)).size).toBe(CATEGORY_SEED.length);
  });
});

describe.skipIf(!testUrl)("seedCategories (PostgreSQL)", () => {
  const { db, close } = testUrl ? openTestDb() : { db: undefined!, close: async () => {} };
  afterAll(() => close());

  test("idempotente y no reactiva categorías retiradas", async () => {
    const r = await inRollback(db, async (tx) => {
      const seed = [{ ...CATEGORY_SEED[0]!, id: Bun.randomUUIDv7(), slug: uniqueSlug("cat") }];
      const first = await seedCategories(tx, seed);
      const second = await seedCategories(tx, seed);
      await tx
        .update(categoryTerms)
        .set({ deletedAt: new Date() })
        .where(eq(categoryTerms.id, seed[0]!.id));
      await seedCategories(tx, seed);
      const listed = await new DrizzleCraftTaxonomyRepository(tx).listCategories();
      return { first, second, visible: listed.some((c) => c.id === seed[0]!.id) };
    });
    expect(r.first).toEqual({ categories: 1, written: 1 });
    expect(r.second).toEqual({ categories: 1, written: 0 });
    expect(r.visible).toBe(false);
  });
});
