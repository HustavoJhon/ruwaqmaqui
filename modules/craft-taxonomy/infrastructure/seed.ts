// Carga reproducible de los datos semilla (EPIC-04: «datos semilla documentados y reproducibles, no cargados
// manualmente en producción»). Ejecutar con `bun run db:seed` sobre una base ya migrada.
//
// - Idempotente: inserta los términos que faltan y actualiza solo los que cambiaron en seed-data.ts
//   (`IS DISTINCT FROM`). Una segunda ejecución sin cambios no escribe nada.
// - Nunca borra ni reactiva: un término retirado (`deleted_at`) sigue retirado aunque esté en la semilla.
// - Valida todos los términos con el dominio antes de escribir, y lo escribe todo en una transacción.
import { craftTerms, techniqueTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { sql } from "drizzle-orm";
import { CraftTerm, TechniqueTerm } from "../domain/terms";
import type { Database } from "./database";
import { CRAFT_SEED, type CraftSeed, SEED_LOCALE } from "./seed-data";

export interface SeedResult {
  crafts: number;
  techniques: number;
  /** Filas insertadas o actualizadas. 0 si la base ya coincidía con la semilla. */
  written: number;
}

/** Convierte la semilla en términos del dominio. Lanza si alguno incumple un invariante. */
export function buildSeedTerms(seed: readonly CraftSeed[] = CRAFT_SEED) {
  const crafts = seed.map((c) => CraftTerm.restore({ ...c, locale: SEED_LOCALE }));
  const techniques = seed.flatMap((c) =>
    c.techniques.map((t) => TechniqueTerm.restore({ ...t, craftId: c.id, locale: SEED_LOCALE })),
  );
  return { crafts, techniques };
}

/** `(tabla.c1, …) IS DISTINCT FROM (excluded.c1, …)`: solo actualiza si algún valor cambió. */
export const changedColumns = (table: string, columns: string[]) =>
  sql.raw(
    `(${columns.map((c) => `"${table}"."${c}"`).join(", ")}) is distinct from ` +
      `(${columns.map((c) => `excluded."${c}"`).join(", ")})`,
  );

export async function seedCraftTaxonomy(
  db: Database,
  seed: readonly CraftSeed[] = CRAFT_SEED,
): Promise<SeedResult> {
  const { crafts, techniques } = buildSeedTerms(seed);
  let written = 0;

  await db.transaction(async (tx) => {
    if (crafts.length > 0) {
      const rows = await tx
        .insert(craftTerms)
        .values(crafts.map((t) => t.toProps()))
        .onConflictDoUpdate({
          target: craftTerms.id,
          set: {
            slug: sql`excluded.slug`,
            name: sql`excluded.name`,
            description: sql`excluded.description`,
            locale: sql`excluded.locale`,
            updatedAt: sql`now()`,
          },
          setWhere: changedColumns("craft_terms", ["slug", "name", "description", "locale"]),
        })
        .returning({ id: craftTerms.id });
      written += rows.length;
    }
    if (techniques.length > 0) {
      const rows = await tx
        .insert(techniqueTerms)
        .values(techniques.map((t) => t.toProps()))
        .onConflictDoUpdate({
          target: techniqueTerms.id,
          set: {
            craftId: sql`excluded.craft_id`,
            slug: sql`excluded.slug`,
            name: sql`excluded.name`,
            description: sql`excluded.description`,
            locale: sql`excluded.locale`,
            updatedAt: sql`now()`,
          },
          setWhere: changedColumns("technique_terms", [
            "craft_id",
            "slug",
            "name",
            "description",
            "locale",
          ]),
        })
        .returning({ id: techniqueTerms.id });
      written += rows.length;
    }
  });

  return { crafts: crafts.length, techniques: techniques.length, written };
}
