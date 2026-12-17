import { afterAll, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { craftTerms, techniqueTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { eq, inArray, sql } from "drizzle-orm";
import { DrizzleCraftTaxonomyRepository } from "./DrizzleCraftTaxonomyRepository";
import { seedCraftTaxonomy } from "./seed";
import { CRAFT_SEED, type CraftSeed } from "./seed-data";
import { inRollback, openTestDb, testUrl, uniqueSlug } from "./test-db";

function customSeed(): CraftSeed[] {
  return [
    {
      id: generateId(),
      slug: uniqueSlug("t-ceramica"),
      name: "Cerámica de prueba",
      description: "Oficio de prueba.",
      techniques: [
        { id: generateId(), slug: "torno", name: "Torno", description: "Técnica de prueba." },
        { id: generateId(), slug: "paleteado", name: "Paleteado", description: "" },
      ],
    },
  ];
}

describe.skipIf(!testUrl)("seedCraftTaxonomy (PostgreSQL)", () => {
  const { db, close } = testUrl ? openTestDb() : { db: undefined!, close: async () => {} };
  afterAll(() => close());

  test("es idempotente: la segunda ejecución no escribe nada ni duplica", async () => {
    const seed = customSeed();
    const result = await inRollback(db, async (tx) => {
      const first = await seedCraftTaxonomy(tx, seed);
      const second = await seedCraftTaxonomy(tx, seed);
      const ids = [seed[0]!.id, ...seed[0]!.techniques.map((t) => t.id)];
      const [counts] = await tx
        .select({
          crafts: sql<number>`(select count(*)::int from craft_terms where id = ${seed[0]!.id})`,
          techniques: sql<number>`count(*)::int`,
        })
        .from(techniqueTerms)
        .where(inArray(techniqueTerms.id, ids));
      return { first, second, counts };
    });
    expect(result.first).toEqual({ crafts: 1, techniques: 2, written: 3 });
    expect(result.second).toEqual({ crafts: 1, techniques: 2, written: 0 });
    expect(result.counts).toEqual({ crafts: 1, techniques: 2 });
  });

  test("la semilla real se carga completa y es idempotente", async () => {
    const result = await inRollback(db, async (tx) => {
      await seedCraftTaxonomy(tx);
      const again = await seedCraftTaxonomy(tx);
      const crafts = await new DrizzleCraftTaxonomyRepository(tx).listCrafts();
      return { again, slugs: crafts.map((c) => c.slug) };
    });
    expect(result.again.written).toBe(0);
    for (const craft of CRAFT_SEED) expect(result.slugs).toContain(craft.slug);
  });

  test("corregir un nombre en la semilla actualiza solo esa fila y conserva el ID", async () => {
    const seed = customSeed();
    const result = await inRollback(db, async (tx) => {
      await seedCraftTaxonomy(tx, seed);
      const corrected = structuredClone(seed);
      corrected[0]!.techniques[0]!.name = "Torno alfarero";
      const run = await seedCraftTaxonomy(tx, corrected);
      const [row] = await tx
        .select({ name: techniqueTerms.name })
        .from(techniqueTerms)
        .where(eq(techniqueTerms.id, seed[0]!.techniques[0]!.id));
      return { written: run.written, name: row?.name };
    });
    expect(result).toEqual({ written: 1, name: "Torno alfarero" });
  });

  test("no reactiva un término retirado", async () => {
    const seed = customSeed();
    const result = await inRollback(db, async (tx) => {
      await seedCraftTaxonomy(tx, seed);
      await tx
        .update(craftTerms)
        .set({ deletedAt: new Date() })
        .where(eq(craftTerms.id, seed[0]!.id));
      const run = await seedCraftTaxonomy(tx, seed);
      const [row] = await tx
        .select({ retired: sql<boolean>`${craftTerms.deletedAt} is not null` })
        .from(craftTerms)
        .where(eq(craftTerms.id, seed[0]!.id));
      return { written: run.written, retired: row?.retired };
    });
    expect(result).toEqual({ written: 0, retired: true });
  });

  test("una semilla inválida no escribe nada", async () => {
    const seed = customSeed();
    seed[0]!.techniques[1]!.slug = "Slug Inválido";
    const result = await inRollback(db, async (tx) => {
      const error = await seedCraftTaxonomy(tx, seed).catch((e: Error) => e.name);
      const rows = await tx.select().from(craftTerms).where(eq(craftTerms.id, seed[0]!.id));
      return { error, rows: rows.length };
    });
    expect(result).toEqual({ error: "InvalidTermError", rows: 0 });
  });
});
