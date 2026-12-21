// API HTTP de catalog. apps/api la monta en /api/catalog y apps/web la consume con hono/client a partir del tipo
// CatalogRouter (ARQ §07).
//
// Públicas (sin sesión): solo productos publicados de artesanos publicados; revalidables con ETag.
//   GET /products?q&categoryId&craftId&materialId&techniqueId&regionId&availability&artisanId&page
//                                         200 { products, page, hasMore }
//   GET /products/:productId              200 { product } · 404 product_not_found
//   GET /media/products/:productId/:file  200 imagen (inmutable) · 404
// Del artesano (sesión obligatoria, 401 unauthorized; no cacheables). Solo actúan sobre productos del perfil de
// la cuenta de la sesión: el de otro artesano responde 404 como si no existiera.
//   GET    /me/products                   200 { products } · 409 artisan_profile_required
//   POST   /me/products                   201 { product } · 400 invalid_product | invalid_body · 409
//   GET    /me/products/:id               200 { product } · 404 product_not_found
//   PUT    /me/products/:id               200 · 400 · 404 · 422 product_incomplete
//   POST   /me/products/:id/publication   200 · 404 · 409 product_state · 422 product_incomplete
//   DELETE /me/products/:id/publication   200 · 404 · 409 product_state
//   POST   /me/products/:id/archive       200 · 404 · 409 product_state
//   DELETE /me/products/:id/archive       200 · 404 · 409 product_state (vuelve a borrador)
//   POST   /me/products/:id/images        201 (multipart: file, altText) · 400 · 404 · 413
//   PUT    /me/products/:id/images/order  200 { imageIds } · 400 · 404
//   PUT    /me/products/:id/images/:imageId   200 { altText } · 400 · 404
//   DELETE /me/products/:id/images/:imageId   200 · 404 · 422 product_incomplete
import { Hono } from "hono";
import type { Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { etag } from "hono/etag";
import { createMiddleware } from "hono/factory";
import { validator } from "hono/validator";
import {
  type Account,
  ArtisanProfileRequiredError,
  ProductNotFoundError,
} from "../application/ports";
import type { Catalog } from "../application/products";
import type { OwnerProductView } from "../application/views";
import { InvalidProductError, ProductStateError } from "../domain/product";
import { PRODUCT_LIMITS } from "../domain/rules";
import { parseAltText, parseCatalogQuery, parseImageOrder, parseProductInput } from "./input";

export const PUBLIC_CACHE_CONTROL = "public, no-cache";
/** Cada imagen tiene una clave única que nunca se reescribe: se puede guardar indefinidamente. */
export const MEDIA_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const MAX_BODY_BYTES = 64 * 1024;
/** La foto más el sobrecoste del multipart. */
export const MAX_UPLOAD_BYTES = PRODUCT_LIMITS.imageBytesMax + 64 * 1024;

export interface CatalogRouterDeps {
  catalog: Catalog;
  resolveAccount(request: Request): Promise<Account | null>;
}

function failure(c: Context, error: unknown) {
  if (error instanceof InvalidProductError)
    return c.json({ error: "invalid_product" as const, issues: error.issues }, 400);
  if (error instanceof ProductStateError && error.code === "incomplete")
    return c.json({ error: "product_incomplete" as const, missing: error.missing }, 422);
  if (error instanceof ProductStateError)
    return c.json({ error: "product_state" as const, code: error.code }, 409);
  if (error instanceof ProductNotFoundError)
    return c.json({ error: "product_not_found" as const }, 404);
  if (error instanceof ArtisanProfileRequiredError)
    return c.json({ error: "artisan_profile_required" as const }, 409);
  throw error;
}

export function createCatalogRouter(deps: CatalogRouterDeps) {
  const { catalog } = deps;
  const requireAccount = createMiddleware<{ Variables: { account: Account } }>(async (c, next) => {
    c.header("Cache-Control", "no-store");
    const account = await deps.resolveAccount(c.req.raw);
    if (!account) return c.json({ error: "unauthorized" as const }, 401);
    c.set("account", account);
    await next();
  });
  const limit = (maxSize: number) =>
    bodyLimit({ maxSize, onError: (c) => c.json({ error: "body_too_large" as const }, 413) });

  const productBody = validator("json", (value, c) => {
    const content = parseProductInput(value);
    if (!content) return c.json({ error: "invalid_body" as const }, 400);
    return content;
  });
  const orderBody = validator("json", (value, c) => {
    const imageIds = parseImageOrder(value);
    if (!imageIds) return c.json({ error: "invalid_body" as const }, 400);
    return { imageIds };
  });
  const altBody = validator("json", (value, c) => {
    const altText = parseAltText(value);
    if (altText === null) return c.json({ error: "invalid_body" as const }, 400);
    return { altText };
  });

  /** Ejecuta un comando del artesano y responde con el producto, o con el error traducido. */
  const run = async <T extends OwnerProductView>(
    c: Context,
    action: () => Promise<T>,
    status: 200 | 201 = 200,
  ) => {
    try {
      return c.json({ product: await action() }, status);
    } catch (error) {
      return failure(c, error);
    }
  };

  return new Hono<{ Variables: { account: Account } }>()
    .use("/products", etag())
    .use("/products/*", etag())
    .get(
      "/products",
      validator("query", (value) => parseCatalogQuery(value)),
      async (c) => {
        c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
        return c.json(await catalog.searchCatalog(c.req.valid("query")), 200);
      },
    )
    .get("/products/:productId", async (c) => {
      const product = await catalog.getPublicProduct(c.req.param("productId"));
      if (!product) return c.json({ error: "product_not_found" as const }, 404);
      c.header("Cache-Control", PUBLIC_CACHE_CONTROL);
      return c.json({ product }, 200);
    })
    .get("/media/products/:productId/:file", async (c) => {
      const media = await catalog.getMedia(
        `products/${c.req.param("productId")}/${c.req.param("file")}`,
      );
      if (!media) return c.json({ error: "media_not_found" as const }, 404);
      return c.body(media.bytes as Uint8Array<ArrayBuffer>, 200, {
        "Content-Type": media.contentType,
        "Cache-Control": MEDIA_CACHE_CONTROL,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      });
    })
    .get("/me/products", requireAccount, async (c) => {
      try {
        return c.json({ products: await catalog.listOwnProducts(c.get("account")) }, 200);
      } catch (error) {
        return failure(c, error);
      }
    })
    .post("/me/products", requireAccount, limit(MAX_BODY_BYTES), productBody, (c) =>
      run(c, () => catalog.createProduct(c.get("account"), c.req.valid("json")), 201),
    )
    .get("/me/products/:productId", requireAccount, (c) =>
      run(c, () => catalog.getOwnProduct(c.get("account"), c.req.param("productId"))),
    )
    .put("/me/products/:productId", requireAccount, limit(MAX_BODY_BYTES), productBody, (c) =>
      run(c, () =>
        catalog.updateProduct(c.get("account"), c.req.param("productId"), c.req.valid("json")),
      ),
    )
    .post("/me/products/:productId/publication", requireAccount, (c) =>
      run(c, () => catalog.publishProduct(c.get("account"), c.req.param("productId"))),
    )
    .delete("/me/products/:productId/publication", requireAccount, (c) =>
      run(c, () => catalog.unpublishProduct(c.get("account"), c.req.param("productId"))),
    )
    .post("/me/products/:productId/archive", requireAccount, (c) =>
      run(c, () => catalog.archiveProduct(c.get("account"), c.req.param("productId"))),
    )
    .delete("/me/products/:productId/archive", requireAccount, (c) =>
      run(c, () => catalog.restoreProduct(c.get("account"), c.req.param("productId"))),
    )
    .post("/me/products/:productId/images", requireAccount, limit(MAX_UPLOAD_BYTES), async (c) => {
      const form = await c.req.parseBody().catch(() => null);
      const file = form?.file;
      const altText = form?.altText ?? "";
      if (!(file instanceof File) || typeof altText !== "string")
        return c.json({ error: "invalid_body" as const }, 400);
      const bytes = new Uint8Array(await file.arrayBuffer());
      return run(
        c,
        () => catalog.addImage(c.get("account"), c.req.param("productId"), bytes, altText),
        201,
      );
    })
    .put(
      "/me/products/:productId/images/order",
      requireAccount,
      limit(MAX_BODY_BYTES),
      orderBody,
      (c) =>
        run(c, () =>
          catalog.reorderImages(
            c.get("account"),
            c.req.param("productId"),
            c.req.valid("json").imageIds,
          ),
        ),
    )
    .put(
      "/me/products/:productId/images/:imageId",
      requireAccount,
      limit(MAX_BODY_BYTES),
      altBody,
      (c) =>
        run(c, () =>
          catalog.updateImage(
            c.get("account"),
            c.req.param("productId"),
            c.req.param("imageId"),
            c.req.valid("json").altText,
          ),
        ),
    )
    .delete("/me/products/:productId/images/:imageId", requireAccount, (c) =>
      run(c, () =>
        catalog.removeImage(c.get("account"), c.req.param("productId"), c.req.param("imageId")),
      ),
    );
}

export type CatalogRouter = ReturnType<typeof createCatalogRouter>;
