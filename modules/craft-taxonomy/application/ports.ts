// Puerto de lectura de la taxonomía. Lo implementa infrastructure/ (Drizzle); las pruebas usan uno en memoria.
// Solo devuelve términos vigentes: los retirados (`deleted_at`) no aparecen, aunque su ID siga reservado.
import type {
  CategoryTerm,
  CraftTerm,
  MaterialTerm,
  RegionTerm,
  TechniqueTerm,
} from "../domain/terms";

export interface CraftTaxonomyReader {
  listCrafts(): Promise<CraftTerm[]>;
  getCraft(craftId: string): Promise<CraftTerm | null>;
  listTechniquesByCraft(craftId: string): Promise<TechniqueTerm[]>;
  listMaterials(): Promise<MaterialTerm[]>;
  listCategories(): Promise<CategoryTerm[]>;
  listRegions(): Promise<RegionTerm[]>;
}
