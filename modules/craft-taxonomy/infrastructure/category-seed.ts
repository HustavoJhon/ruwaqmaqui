// Carga reproducible de las categorías de producto, con las mismas garantías que ./seed.ts: idempotente,
// sin borrar ni reactivar términos retirados, validada con el dominio y en una transacción.
import { categoryTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { sql } from "drizzle-orm";
import { CategoryTerm } from "../domain/terms";
import { CATEGORY_SEED, type CategorySeed } from "./category-seed-data";
import type { Database } from "./database";
import { changedColumns } from "./seed";
import { SEED_LOCALE } from "./seed-data";

export const buildCategoryTerms = (seed: readonly CategorySeed[] = CATEGORY_SEED) =>
  seed.map((c) => CategoryTerm.restore({ ...c, locale: SEED_LOCALE }));

/** Devuelve cuántas categorías hay en la semilla y cuántas filas se insertaron o actualizaron. */
export async function seedCategories(
  db: Database,
  seed: readonly CategorySeed[] = CATEGORY_SEED,
): Promise<{ categories: number; written: number }> {
  const terms = buildCategoryTerms(seed);
  if (terms.length === 0) return { categories: 0, written: 0 };
  const rows = await db.transaction((tx) =>
    tx
      .insert(categoryTerms)
      .values(terms.map((t) => t.toProps()))
      .onConflictDoUpdate({
        target: categoryTerms.id,
        set: {
          slug: sql`excluded.slug`,
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          locale: sql`excluded.locale`,
          updatedAt: sql`now()`,
        },
        setWhere: changedColumns("category_terms", ["slug", "name", "description", "locale"]),
      })
      .returning({ id: categoryTerms.id }),
  );
  return { categories: terms.length, written: rows.length };
}
