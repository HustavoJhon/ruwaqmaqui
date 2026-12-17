import { afterAll, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { craftTerms, techniqueTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { eq } from "drizzle-orm";
import { DrizzleCraftTaxonomyRepository } from "./DrizzleCraftTaxonomyRepository";
import type { Database } from "./database";
import { inRollback, openTestDb, testUrl, uniqueSlug } from "./test-db";

const term = (name: string, extra: Record<string, unknown> = {}) => ({
  id: generateId(),
  slug: uniqueSlug(`t-${name.toLowerCase()}`),
  name,
  description: `${name}.`,
  locale: "es",
  ...extra,
});

/** Dos oficios con técnicas, más un oficio y una técnica retirados. */
async function fixture(tx: Database) {
  const ceramica = term("Ceramica");
  const textil = term("Textil");
  const retirado = term("Retirado", { deletedAt: new Date() });
  await tx.insert(craftTerms).values([ceramica, textil, retirado]);
  const torno = { ...term("Torno"), craftId: ceramica.id };
  const vieja = { ...term("Vieja"), craftId: ceramica.id, deletedAt: new Date() };
  const telar = { ...term("Telar"), craftId: textil.id };
  const huerfana = { ...term("Huerfana"), craftId: retirado.id };
  await tx.insert(techniqueTerms).values([torno, vieja, telar, huerfana]);
  return { ceramica, textil, retirado, torno, telar };
}

/** Código SQLSTATE de una operación ejecutada en un savepoint, para seguir usando la transacción. */
const sqlState = (tx: Database, op: (t: Database) => Promise<unknown>) =>
  tx
    .transaction((t) => op(t as unknown as Database))
    .then(
      () => null,
      (e: { cause?: { code?: string }; code?: string }) => e.cause?.code ?? e.code ?? "sin código",
    );

describe.skipIf(!testUrl)("DrizzleCraftTaxonomyRepository (PostgreSQL)", () => {
  const { db, close } = testUrl ? openTestDb() : { db: undefined!, close: async () => {} };
  afterAll(() => close());

  test("listCrafts y getCraft devuelven solo oficios vigentes", async () => {
    const r = await inRollback(db, async (tx) => {
      const f = await fixture(tx);
      const repo = new DrizzleCraftTaxonomyRepository(tx);
      const ids = (await repo.listCrafts()).map((c) => c.id);
      return {
        listed: [f.ceramica.id, f.textil.id].every((id) => ids.includes(id)),
        retiredListed: ids.includes(f.retirado.id),
        get: (await repo.getCraft(f.textil.id))?.name,
        getRetired: await repo.getCraft(f.retirado.id),
        getMissing: await repo.getCraft(generateId()),
      };
    });
    expect(r).toEqual({
      listed: true,
      retiredListed: false,
      get: "Textil",
      getRetired: null,
      getMissing: null,
    });
  });

  test("listTechniquesByCraft no mezcla oficios y excluye técnicas u oficios retirados", async () => {
    const r = await inRollback(db, async (tx) => {
      const f = await fixture(tx);
      const repo = new DrizzleCraftTaxonomyRepository(tx);
      const names = async (id: string) =>
        (await repo.listTechniquesByCraft(id)).map((t) => [t.name, t.craftId === id]);
      return {
        ceramica: await names(f.ceramica.id),
        textil: await names(f.textil.id),
        retirado: await names(f.retirado.id),
      };
    });
    expect(r).toEqual({ ceramica: [["Torno", true]], textil: [["Telar", true]], retirado: [] });
  });

  test("restricciones: técnica sin oficio, slug repetido en un oficio y borrado de un oficio con técnicas", async () => {
    const r = await inRollback(db, async (tx) => {
      const f = await fixture(tx);
      return {
        orphan: await sqlState(tx, (t) =>
          t.insert(techniqueTerms).values({ ...term("X"), craftId: generateId() }),
        ),
        duplicateSlug: await sqlState(tx, (t) =>
          t
            .insert(techniqueTerms)
            .values({ ...term("Y"), slug: f.torno.slug, craftId: f.ceramica.id }),
        ),
        sameSlugOtherCraft: await sqlState(tx, (t) =>
          t
            .insert(techniqueTerms)
            .values({ ...term("Z"), slug: f.torno.slug, craftId: f.textil.id }),
        ),
        duplicateCraftSlug: await sqlState(tx, (t) =>
          t.insert(craftTerms).values({ ...term("W"), slug: f.ceramica.slug }),
        ),
        deleteCraftWithTechniques: await sqlState(tx, (t) =>
          t.delete(craftTerms).where(eq(craftTerms.id, f.ceramica.id)),
        ),
      };
    });
    expect(r).toEqual({
      orphan: "23503",
      duplicateSlug: "23505",
      sameSlugOtherCraft: null,
      duplicateCraftSlug: "23505",
      deleteCraftWithTechniques: "23001", // restrict_violation (ON DELETE RESTRICT)
    });
  });
});
