// Carga reproducible de materiales y regiones (EPIC-04), con las mismas garantías que ./seed.ts:
// idempotente, sin borrar ni reactivar términos retirados, validada con el dominio y en una transacción.
import { materialTerms, regionTerms } from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { sql } from "drizzle-orm";
import { MaterialTerm, RegionTerm } from "../domain/terms";
import type { Database } from "./database";
import { changedColumns } from "./seed";
import { SEED_LOCALE } from "./seed-data";
import {
  MATERIAL_SEED,
  type MaterialSeed,
  REGION_SEED,
  type RegionSeed,
} from "./vocabulary-seed-data";

export interface VocabularySeed {
  materials: readonly MaterialSeed[];
  regions: readonly RegionSeed[];
}

export interface VocabularySeedResult {
  materials: number;
  regions: number;
  /** Filas insertadas o actualizadas. 0 si la base ya coincidía con la semilla. */
  written: number;
}

export function buildVocabularyTerms(
  seed: VocabularySeed = { materials: MATERIAL_SEED, regions: REGION_SEED },
) {
  return {
    materials: seed.materials.map((m) => MaterialTerm.restore({ ...m, locale: SEED_LOCALE })),
    regions: seed.regions.map((r) => RegionTerm.restore({ ...r, locale: SEED_LOCALE })),
  };
}

export async function seedVocabulary(
  db: Database,
  seed: VocabularySeed = { materials: MATERIAL_SEED, regions: REGION_SEED },
): Promise<VocabularySeedResult> {
  const { materials, regions } = buildVocabularyTerms(seed);
  let written = 0;

  await db.transaction(async (tx) => {
    if (materials.length > 0) {
      const rows = await tx
        .insert(materialTerms)
        .values(materials.map((t) => t.toProps()))
        .onConflictDoUpdate({
          target: materialTerms.id,
          set: {
            slug: sql`excluded.slug`,
            name: sql`excluded.name`,
            description: sql`excluded.description`,
            locale: sql`excluded.locale`,
            updatedAt: sql`now()`,
          },
          setWhere: changedColumns("material_terms", ["slug", "name", "description", "locale"]),
        })
        .returning({ id: materialTerms.id });
      written += rows.length;
    }
    if (regions.length > 0) {
      const rows = await tx
        .insert(regionTerms)
        .values(regions.map((t) => t.toProps()))
        .onConflictDoUpdate({
          target: regionTerms.id,
          set: {
            countryCode: sql`excluded.country_code`,
            slug: sql`excluded.slug`,
            name: sql`excluded.name`,
            locale: sql`excluded.locale`,
            updatedAt: sql`now()`,
          },
          setWhere: changedColumns("region_terms", ["country_code", "slug", "name", "locale"]),
        })
        .returning({ id: regionTerms.id });
      written += rows.length;
    }
  });

  return { materials: materials.length, regions: regions.length, written };
}
