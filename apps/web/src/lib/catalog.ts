// Cliente del catálogo (EPIC-08) para apps/web: RPC tipado con hono/client sobre el tipo del router del módulo.
// Mismo origen: la cookie de sesión (HttpOnly) la envía el navegador.
//
// Las lecturas devuelven datos o null (404) y lanzan CatalogApiError ante lo inesperado; las escrituras
// devuelven un resultado con el motivo del fallo, para que la interfaz muestre el mensaje adecuado.
import type {
  ArtisanCard,
  Availability,
  CatalogPage,
  CatalogRouter,
  OwnerProductSummary,
  OwnerProductView,
  ProductCardView,
  ProductContent,
  ProductDisplay,
  ProductIssue,
  PublicationRequirement,
  PublicProductView,
} from "@ruwaqmaqui/catalog";
import { hc } from "hono/client";

export type {
  ArtisanCard,
  CatalogPage,
  OwnerProductSummary,
  OwnerProductView,
  ProductCardView,
  ProductContent,
  ProductDisplay,
  PublicProductView,
};

export class CatalogApiError extends Error {
  override name = "CatalogApiError";
  constructor(readonly status: number) {
    super(`La API del catálogo respondió ${status}.`);
  }
}

export type ProductFailure =
  | { kind: "invalid"; issues: ProductIssue[] }
  | { kind: "incomplete"; missing: PublicationRequirement[] }
  | { kind: "state"; code: string }
  | { kind: "not_found" }
  | { kind: "profile_required" }
  | { kind: "too_large" }
  | { kind: "signed_out" }
  | { kind: "unavailable" };

export type ProductResult =
  | { ok: true; product: OwnerProductView }
  | { ok: false; failure: ProductFailure };

export async function toProductResult(res: Response): Promise<ProductResult> {
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (res.ok && body?.product) return { ok: true, product: body.product as OwnerProductView };
  const error = body?.error;
  if (res.status === 401) return { ok: false, failure: { kind: "signed_out" } };
  if (res.status === 413) return { ok: false, failure: { kind: "too_large" } };
  if (error === "invalid_product")
    return { ok: false, failure: { kind: "invalid", issues: body?.issues as ProductIssue[] } };
  if (error === "product_incomplete")
    return {
      ok: false,
      failure: { kind: "incomplete", missing: body?.missing as PublicationRequirement[] },
    };
  if (error === "product_state")
    return { ok: false, failure: { kind: "state", code: String(body?.code) } };
  if (error === "product_not_found") return { ok: false, failure: { kind: "not_found" } };
  if (error === "artisan_profile_required")
    return { ok: false, failure: { kind: "profile_required" } };
  return { ok: false, failure: { kind: "unavailable" } };
}

const attempt = (call: () => Promise<Response>) =>
  call().then(
    toProductResult,
    (): ProductResult => ({ ok: false, failure: { kind: "unavailable" } }),
  );

/** Filtros del catálogo público, tal como viajan a la API. */
export interface CatalogFilter {
  q?: string;
  categoryId?: string;
  craftId?: string;
  materialId?: string;
  techniqueId?: string;
  regionId?: string;
  availability?: Availability;
  artisanId?: string;
  page?: number;
}

export function createCatalogClient(options: { baseUrl: string; fetch?: typeof fetch }) {
  const base = `${options.baseUrl}/api/catalog`;
  const client = hc<CatalogRouter>(base, { fetch: options.fetch });
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const product = () => client.me.products[":productId"];

  return {
    async search(filter: CatalogFilter = {}): Promise<CatalogPage> {
      // hono/client omite los valores undefined de la consulta.
      const res = await client.products.$get({
        query: {
          q: filter.q || undefined,
          categoryId: filter.categoryId || undefined,
          craftId: filter.craftId || undefined,
          materialId: filter.materialId || undefined,
          techniqueId: filter.techniqueId || undefined,
          regionId: filter.regionId || undefined,
          availability: filter.availability || undefined,
          artisanId: filter.artisanId || undefined,
          page: filter.page && filter.page > 1 ? filter.page : undefined,
        },
      });
      if (!res.ok) throw new CatalogApiError(res.status);
      return (await res.json()) as CatalogPage;
    },

    async getPublic(productId: string): Promise<PublicProductView | null> {
      const res = await client.products[":productId"].$get({ param: { productId } });
      const status: number = res.status;
      if (status === 404) return null;
      if (!res.ok) throw new CatalogApiError(status);
      return ((await res.json()) as { product: PublicProductView }).product;
    },

    /** Productos del artesano de la sesión; null si todavía no tiene perfil de artesano. */
    async listOwn(): Promise<OwnerProductSummary[] | null> {
      const res = await client.me.products.$get();
      const status: number = res.status;
      if (status === 409) return null;
      if (!res.ok) throw new CatalogApiError(status);
      return ((await res.json()) as { products: OwnerProductSummary[] }).products;
    },

    /** Un producto propio; null si no existe, es de otro artesano o la cuenta aún no tiene perfil (409). */
    async getOwn(productId: string): Promise<OwnerProductView | null> {
      const res = await product().$get({ param: { productId } });
      const status: number = res.status;
      if (status === 404 || status === 409) return null;
      if (!res.ok) throw new CatalogApiError(status);
      return ((await res.json()) as { product: OwnerProductView }).product;
    },

    create: (content: ProductContent) => attempt(() => client.me.products.$post({ json: content })),
    update: (productId: string, content: ProductContent) =>
      attempt(() => product().$put({ param: { productId }, json: content })),
    publish: (productId: string) =>
      attempt(() => product().publication.$post({ param: { productId } })),
    unpublish: (productId: string) =>
      attempt(() => product().publication.$delete({ param: { productId } })),
    archive: (productId: string) =>
      attempt(() => product().archive.$post({ param: { productId } })),
    restore: (productId: string) =>
      attempt(() => product().archive.$delete({ param: { productId } })),

    /** Sube una foto (multipart). El servidor comprueba el tipo real y las dimensiones. */
    uploadImage: (productId: string, file: Blob, altText: string) => {
      const form = new FormData();
      form.set("file", file);
      form.set("altText", altText);
      return attempt(() =>
        doFetch(`${base}/me/products/${encodeURIComponent(productId)}/images`, {
          method: "POST",
          body: form,
          credentials: "same-origin",
        }),
      );
    },
    updateImageAlt: (productId: string, imageId: string, altText: string) =>
      attempt(() =>
        product().images[":imageId"].$put({
          param: { productId, imageId },
          json: { altText },
        }),
      ),
    reorderImages: (productId: string, imageIds: string[]) =>
      attempt(() => product().images.order.$put({ param: { productId }, json: { imageIds } })),
    removeImage: (productId: string, imageId: string) =>
      attempt(() => product().images[":imageId"].$delete({ param: { productId, imageId } })),
  };
}

export const catalog = createCatalogClient({
  baseUrl: typeof window === "undefined" ? "" : window.location.origin,
});
