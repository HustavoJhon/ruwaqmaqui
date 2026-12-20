// Composition root del módulo (docs/architecture/00-principios.md, principio 5): sin contenedor de DI.
// apps/api le pasa la conexión Drizzle y monta `router`. Otros módulos usarán `queries` por llamada directa
// (consulta síncrona de solo lectura permitida en docs/architecture/03-dependencias/dependencias-permitidas.md).
import {
  makeGetCraftTerm,
  makeListCategories,
  makeListCrafts,
  makeListMaterials,
  makeListRegions,
  makeListTechniquesByCraft,
} from "./application/queries";
import type { Database } from "./infrastructure/database";
import { DrizzleCraftTaxonomyRepository } from "./infrastructure/DrizzleCraftTaxonomyRepository";
import { createCraftTaxonomyRouter } from "./presentation/router";

export function createCraftTaxonomyModule(deps: { db: Database }) {
  const reader = new DrizzleCraftTaxonomyRepository(deps.db);
  const queries = {
    listCrafts: makeListCrafts({ reader }),
    getCraftTerm: makeGetCraftTerm({ reader }),
    listTechniquesByCraft: makeListTechniquesByCraft({ reader }),
    listMaterials: makeListMaterials({ reader }),
    listCategories: makeListCategories({ reader }),
    listRegions: makeListRegions({ reader }),
  };
  return { router: createCraftTaxonomyRouter(queries), queries };
}

export type CraftTaxonomyModule = ReturnType<typeof createCraftTaxonomyModule>;
