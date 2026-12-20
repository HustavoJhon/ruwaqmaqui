// Queries públicas del contrato (docs/architecture/04-contratos/craft-taxonomy.md): lectura sin autenticación.
//
// - Un ID que no es un UUIDv7 no puede existir: se responde "no encontrado" sin consultar la base.
// - Orden alfabético según el idioma de cada término (Intl.Collator), estable para la interfaz.
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import type {
  CategoryTerm,
  CraftTerm,
  MaterialTerm,
  RegionTerm,
  TechniqueTerm,
} from "../domain/terms";
import type { CraftTaxonomyReader } from "./ports";

/** Oficio tal como lo ven los consumidores (otros módulos y apps/web). */
export interface CraftTermView {
  id: string;
  slug: string;
  name: string;
  description: string;
  locale: string;
}

/** Técnica tal como la ven los consumidores. Siempre referencia su oficio por ID. */
export interface TechniqueTermView extends CraftTermView {
  craftId: string;
}

/** Material tal como lo ven los consumidores. */
export type MaterialTermView = CraftTermView;

/** Categoría de producto tal como la ven los consumidores. */
export type CategoryTermView = CraftTermView;

/** Región tal como la ven los consumidores: país ISO 3166-1 alfa-2 y nombre en su idioma original. */
export interface RegionTermView {
  id: string;
  countryCode: string;
  slug: string;
  name: string;
  locale: string;
}

const toCraftView = (t: CraftTerm): CraftTermView => t.toProps();
const toMaterialView = (t: MaterialTerm): MaterialTermView => t.toProps();
const toCategoryView = (t: CategoryTerm): CategoryTermView => t.toProps();
const toRegionView = (t: RegionTerm): RegionTermView => t.toProps();
const toTechniqueView = (t: TechniqueTerm): TechniqueTermView => t.toProps();

function byName<T extends { name: string; locale: string; id: string }>(a: T, b: T): number {
  return (
    new Intl.Collator(a.locale, { sensitivity: "base" }).compare(a.name, b.name) ||
    a.id.localeCompare(b.id)
  );
}

export function makeListCrafts(deps: { reader: CraftTaxonomyReader }) {
  return async function listCrafts(): Promise<CraftTermView[]> {
    return (await deps.reader.listCrafts()).map(toCraftView).sort(byName);
  };
}

export function makeGetCraftTerm(deps: { reader: CraftTaxonomyReader }) {
  return async function getCraftTerm(craftId: string): Promise<CraftTermView | null> {
    if (!UUID_V7_PATTERN.test(craftId)) return null;
    const craft = await deps.reader.getCraft(craftId);
    return craft ? toCraftView(craft) : null;
  };
}

/** Técnicas vigentes de un oficio. Un oficio inexistente o con un ID inválido devuelve una lista vacía. */
export function makeListTechniquesByCraft(deps: { reader: CraftTaxonomyReader }) {
  return async function listTechniquesByCraft(craftId: string): Promise<TechniqueTermView[]> {
    if (!UUID_V7_PATTERN.test(craftId)) return [];
    return (await deps.reader.listTechniquesByCraft(craftId)).map(toTechniqueView).sort(byName);
  };
}

export function makeListMaterials(deps: { reader: CraftTaxonomyReader }) {
  return async function listMaterials(): Promise<MaterialTermView[]> {
    return (await deps.reader.listMaterials()).map(toMaterialView).sort(byName);
  };
}

export function makeListCategories(deps: { reader: CraftTaxonomyReader }) {
  return async function listCategories(): Promise<CategoryTermView[]> {
    return (await deps.reader.listCategories()).map(toCategoryView).sort(byName);
  };
}

/** Regiones vigentes, agrupadas por país y en orden alfabético dentro de cada uno. */
export function makeListRegions(deps: { reader: CraftTaxonomyReader }) {
  return async function listRegions(): Promise<RegionTermView[]> {
    return (await deps.reader.listRegions())
      .map(toRegionView)
      .sort((a, b) => a.countryCode.localeCompare(b.countryCode) || byName(a, b));
  };
}

export type ListCrafts = ReturnType<typeof makeListCrafts>;
export type ListCategories = ReturnType<typeof makeListCategories>;
export type ListMaterials = ReturnType<typeof makeListMaterials>;
export type ListRegions = ReturnType<typeof makeListRegions>;
export type GetCraftTerm = ReturnType<typeof makeGetCraftTerm>;
export type ListTechniquesByCraft = ReturnType<typeof makeListTechniquesByCraft>;
