// Implementación Drizzle del puerto de lectura (application/ports.ts). Sin JOIN contra tablas de otros
// módulos: cada consumidor pasa por el contrato público (docs/architecture/03-dependencias).
import {
  categoryTerms,
  craftTerms,
  materialTerms,
  regionTerms,
  techniqueTerms,
} from "@ruwaqmaqui/db/schema/craft-taxonomy";
import { and, asc, eq, isNull } from "drizzle-orm";
import type { CraftTaxonomyReader } from "../application/ports";
import { CategoryTerm, CraftTerm, MaterialTerm, RegionTerm, TechniqueTerm } from "../domain/terms";
import type { Database } from "./database";

const craftColumns = {
  id: craftTerms.id,
  slug: craftTerms.slug,
  name: craftTerms.name,
  description: craftTerms.description,
  locale: craftTerms.locale,
};

const techniqueColumns = {
  id: techniqueTerms.id,
  craftId: techniqueTerms.craftId,
  slug: techniqueTerms.slug,
  name: techniqueTerms.name,
  description: techniqueTerms.description,
  locale: techniqueTerms.locale,
};

export class DrizzleCraftTaxonomyRepository implements CraftTaxonomyReader {
  constructor(private readonly db: Database) {}

  async listCrafts(): Promise<CraftTerm[]> {
    const rows = await this.db
      .select(craftColumns)
      .from(craftTerms)
      .where(isNull(craftTerms.deletedAt))
      .orderBy(asc(craftTerms.slug));
    return rows.map((row) => CraftTerm.restore(row));
  }

  async getCraft(craftId: string): Promise<CraftTerm | null> {
    const [row] = await this.db
      .select(craftColumns)
      .from(craftTerms)
      .where(and(eq(craftTerms.id, craftId), isNull(craftTerms.deletedAt)));
    return row ? CraftTerm.restore(row) : null;
  }

  /** Técnicas vigentes de un oficio vigente: si el oficio está retirado, no devuelve ninguna. */
  async listTechniquesByCraft(craftId: string): Promise<TechniqueTerm[]> {
    const rows = await this.db
      .select(techniqueColumns)
      .from(techniqueTerms)
      .innerJoin(craftTerms, eq(craftTerms.id, techniqueTerms.craftId))
      .where(
        and(
          eq(techniqueTerms.craftId, craftId),
          isNull(techniqueTerms.deletedAt),
          isNull(craftTerms.deletedAt),
        ),
      )
      .orderBy(asc(techniqueTerms.slug));
    return rows.map((row) => TechniqueTerm.restore(row));
  }

  async listMaterials(): Promise<MaterialTerm[]> {
    const rows = await this.db
      .select({
        id: materialTerms.id,
        slug: materialTerms.slug,
        name: materialTerms.name,
        description: materialTerms.description,
        locale: materialTerms.locale,
      })
      .from(materialTerms)
      .where(isNull(materialTerms.deletedAt))
      .orderBy(asc(materialTerms.slug));
    return rows.map((row) => MaterialTerm.restore(row));
  }

  async listCategories(): Promise<CategoryTerm[]> {
    const rows = await this.db
      .select({
        id: categoryTerms.id,
        slug: categoryTerms.slug,
        name: categoryTerms.name,
        description: categoryTerms.description,
        locale: categoryTerms.locale,
      })
      .from(categoryTerms)
      .where(isNull(categoryTerms.deletedAt))
      .orderBy(asc(categoryTerms.slug));
    return rows.map((row) => CategoryTerm.restore(row));
  }

  async listRegions(): Promise<RegionTerm[]> {
    const rows = await this.db
      .select({
        id: regionTerms.id,
        countryCode: regionTerms.countryCode,
        slug: regionTerms.slug,
        name: regionTerms.name,
        locale: regionTerms.locale,
      })
      .from(regionTerms)
      .where(isNull(regionTerms.deletedAt))
      .orderBy(asc(regionTerms.countryCode), asc(regionTerms.slug));
    return rows.map((row) => RegionTerm.restore(row));
  }
}
