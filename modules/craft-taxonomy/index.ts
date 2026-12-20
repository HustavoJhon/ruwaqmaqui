// Contrato público de modules/craft-taxonomy (docs/architecture/04-contratos/craft-taxonomy.md).
// Solo se exporta lo que el contrato declara; domain/, application/ e infrastructure/ no se exportan.
// Pendiente del contrato: los Commands registerCraftTerm (requiere el rol Administrador, EPIC-06) y
// reportMissingCraft (US-04.1.2), y el evento TécnicaRegistrada.
export { createCraftTaxonomyModule, type CraftTaxonomyModule } from "./module";
export type {
  CategoryTermView,
  CraftTermView,
  MaterialTermView,
  RegionTermView,
  TechniqueTermView,
} from "./application/queries";
export type { CraftTaxonomyRouter } from "./presentation/router";
