// Cliente de la taxonomía de oficios (EPIC-04) para apps/web: RPC tipado con hono/client sobre el tipo del
// router del módulo (ARQ §07). Solo se importa el tipo: ningún código del servidor llega al navegador.
import type {
  CategoryTermView,
  CraftTaxonomyRouter,
  CraftTermView,
  MaterialTermView,
  RegionTermView,
  TechniqueTermView,
} from "@ruwaqmaqui/craft-taxonomy";
import { hc } from "hono/client";

export type {
  CategoryTermView,
  CraftTermView,
  MaterialTermView,
  RegionTermView,
  TechniqueTermView,
};

export interface CraftWithTechniques {
  craft: CraftTermView;
  techniques: TechniqueTermView[];
}

/** Respuesta inesperada de la API (no 2xx, salvo el 404 de un oficio inexistente). */
export class CraftTaxonomyApiError extends Error {
  override name = "CraftTaxonomyApiError";
  constructor(readonly status: number) {
    super(`La API de oficios respondió ${status}.`);
  }
}

export function createCraftTaxonomyClient(options: { baseUrl: string; fetch?: typeof fetch }) {
  const client = hc<CraftTaxonomyRouter>(`${options.baseUrl}/api/craft-taxonomy`, {
    fetch: options.fetch,
  });

  return {
    async listCrafts(): Promise<CraftTermView[]> {
      const res = await client.crafts.$get();
      if (!res.ok) throw new CraftTaxonomyApiError(res.status);
      return (await res.json()).crafts;
    },

    async listMaterials(): Promise<MaterialTermView[]> {
      const res = await client.materials.$get();
      if (!res.ok) throw new CraftTaxonomyApiError(res.status);
      return (await res.json()).materials;
    },

    /** Categorías de producto (EPIC-08). */
    async listCategories(): Promise<CategoryTermView[]> {
      const res = await client.categories.$get();
      if (!res.ok) throw new CraftTaxonomyApiError(res.status);
      return (await res.json()).categories;
    },

    async listRegions(): Promise<RegionTermView[]> {
      const res = await client.regions.$get();
      if (!res.ok) throw new CraftTaxonomyApiError(res.status);
      return (await res.json()).regions;
    },

    /** El oficio y sus técnicas, o `null` si no existe (404). */
    async getCraftWithTechniques(craftId: string): Promise<CraftWithTechniques | null> {
      const res = await client.crafts[":craftId"].techniques.$get({ param: { craftId } });
      // Los tipos solo conocen 200 y 404, pero app.onError puede responder 500: se guarda como number.
      const status: number = res.status;
      if (status === 404) return null;
      if (!res.ok) throw new CraftTaxonomyApiError(status);
      return (await res.json()) as CraftWithTechniques;
    },
  };
}

/** Cliente del navegador: mismo origen (la API sirve la web en producción; Vite hace de proxy en desarrollo). */
export const craftTaxonomy = createCraftTaxonomyClient({
  baseUrl: typeof window === "undefined" ? "" : window.location.origin,
});
