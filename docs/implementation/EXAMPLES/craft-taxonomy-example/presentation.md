# `craft-taxonomy` — Capa de presentación

```ts
// presentation/router.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { RegisterCraftTermInputSchema } from "../application/commands/registerCraftTerm";

export function createCraftTaxonomyRouter(deps: {
  registerCraftTerm: ReturnType<typeof makeRegisterCraftTerm>;
  listCrafts: ReturnType<typeof makeListCrafts>;
  listTechniquesByCraft: ReturnType<typeof makeListTechniquesByCraft>;
  getCraftTerm: ReturnType<typeof makeGetCraftTerm>;
  requireRole: (role: string) => MiddlewareHandler;
}) {
  const router = new Hono();

  // Queries — lectura pública, sin restricción (docs/architecture/06-apis/apis-publicas-esperadas.md)
  router.get("/crafts", async (c) => c.json(await deps.listCrafts()));
  router.get("/crafts/:craftId", async (c) => {
    const craft = await deps.getCraftTerm(c.req.param("craftId"));
    return craft ? c.json(craft) : c.notFound();
  });
  router.get("/crafts/:craftId/techniques", async (c) =>
    c.json(await deps.listTechniquesByCraft(c.req.param("craftId")))
  );

  // Command — solo Administrador (docs/architecture/04-contratos/craft-taxonomy.md)
  router.post(
    "/crafts",
    deps.requireRole("Administrador"),
    zValidator("json", RegisterCraftTermInputSchema),
    async (c) => {
      const result = await deps.registerCraftTerm(c.req.valid("json"));
      return c.json(result, 201);
    }
  );

  return router;
}
```

## `index.ts` — único punto de exportación pública

```ts
// index.ts
export type { CraftTermView } from "./application/queries/listCrafts";
export type { TechniqueTermView } from "./application/queries/listTechniquesByCraft";
export { createCraftTaxonomyModule } from "./module";

// domain/, application/ (implementaciones), infrastructure/ nunca se exportan directamente
```

```ts
// module.ts — composition root del módulo
export function createCraftTaxonomyModule(deps: { db: Database; eventBus: EventBus }) {
  const repository = new DrizzleCraftTaxonomyRepository(deps.db);
  const registerCraftTerm = makeRegisterCraftTerm({ repository, eventBus: deps.eventBus });
  const listCrafts = makeListCrafts({ repository });
  const listTechniquesByCraft = makeListTechniquesByCraft({ repository });
  const getCraftTerm = makeGetCraftTerm({ repository });

  return {
    router: createCraftTaxonomyRouter({ registerCraftTerm, listCrafts, listTechniquesByCraft, getCraftTerm, requireRole }),
    // API consumida por otros módulos vía query síncrona (docs/architecture/03-dependencias/dependencias-permitidas.md)
    queries: { listCrafts, listTechniquesByCraft, getCraftTerm },
  };
}
```

Nota: `queries` se expone en el retorno del composition root porque `catalog` y `content-authoring` consultan `craft-taxonomy` de forma síncrona directa (excepción ya permitida en `docs/architecture/03-dependencias/dependencias-permitidas.md`) — no vía HTTP interno, sino como llamada de función directa entre módulos ensamblados en el mismo proceso (`apps/api`).
