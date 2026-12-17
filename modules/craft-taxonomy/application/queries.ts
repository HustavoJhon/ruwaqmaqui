// Queries públicas del contrato (docs/architecture/04-contratos/craft-taxonomy.md): lectura sin autenticación.
//
// - Un ID que no es un UUIDv7 no puede existir: se responde "no encontrado" sin consultar la base.
// - Orden alfabético según el idioma de cada término (Intl.Collator), estable para la interfaz.
import { UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import type { CraftTerm, TechniqueTerm } from "../domain/terms";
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

const toCraftView = (t: CraftTerm): CraftTermView => t.toProps();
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

export type ListCrafts = ReturnType<typeof makeListCrafts>;
export type GetCraftTerm = ReturnType<typeof makeGetCraftTerm>;
export type ListTechniquesByCraft = ReturnType<typeof makeListTechniquesByCraft>;
