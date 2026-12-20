// API HTTP de craft-taxonomy: RPC interno de solo lectura (docs/architecture/06-apis/apis-publicas-esperadas.md).
// Pública y sin autenticación. apps/api la monta en /api/craft-taxonomy y apps/web la consume con hono/client
// a partir del tipo CraftTaxonomyRouter (ARQ §07), por eso las rutas se encadenan.
//
//   GET /crafts                       200 { crafts }
//   GET /crafts/:craftId              200 { craft }               · 404 { error: "craft_not_found" }
//   GET /crafts/:craftId/techniques   200 { craft, techniques }   · 404 { error: "craft_not_found" }
//   GET /materials                    200 { materials }
//   GET /categories                   200 { categories }
//   GET /regions                      200 { regions }
//
// Un ID mal formado responde 404, como uno inexistente. Los errores de base de datos llegan a app.onError
// de apps/api (500 genérico, T22). Las respuestas 200 se pueden cachear 5 minutos: el vocabulario cambia poco.
import { Hono } from "hono";
import type {
  GetCraftTerm,
  ListCrafts,
  ListCategories,
  ListMaterials,
  ListRegions,
  ListTechniquesByCraft,
} from "../application/queries";

export const CACHE_CONTROL = "public, max-age=300";
const NOT_FOUND = { error: "craft_not_found" } as const;

export interface CraftTaxonomyRouterDeps {
  listCrafts: ListCrafts;
  getCraftTerm: GetCraftTerm;
  listTechniquesByCraft: ListTechniquesByCraft;
  listMaterials: ListMaterials;
  listCategories: ListCategories;
  listRegions: ListRegions;
}

export function createCraftTaxonomyRouter(deps: CraftTaxonomyRouterDeps) {
  return new Hono()
    .get("/crafts", async (c) => {
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ crafts: await deps.listCrafts() }, 200);
    })
    .get("/crafts/:craftId", async (c) => {
      const craft = await deps.getCraftTerm(c.req.param("craftId"));
      if (!craft) return c.json(NOT_FOUND, 404);
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ craft }, 200);
    })
    .get("/crafts/:craftId/techniques", async (c) => {
      const craftId = c.req.param("craftId");
      const craft = await deps.getCraftTerm(craftId);
      if (!craft) return c.json(NOT_FOUND, 404);
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ craft, techniques: await deps.listTechniquesByCraft(craftId) }, 200);
    })
    .get("/materials", async (c) => {
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ materials: await deps.listMaterials() }, 200);
    })
    .get("/categories", async (c) => {
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ categories: await deps.listCategories() }, 200);
    })
    .get("/regions", async (c) => {
      c.header("Cache-Control", CACHE_CONTROL);
      return c.json({ regions: await deps.listRegions() }, 200);
    });
}

export type CraftTaxonomyRouter = ReturnType<typeof createCraftTaxonomyRouter>;
