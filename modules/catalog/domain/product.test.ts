import { describe, expect, test } from "bun:test";
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import {
  InvalidProductError,
  normalizeProductContent,
  Product,
  type ProductContent,
  ProductStateError,
  PRODUCT_LIMITS as L,
} from "./product";

const now = new Date("2026-12-21T10:00:00Z");
const later = new Date("2026-12-21T11:00:00Z");
const profileId = generateId();

const draft = (overrides: Partial<ProductContent> = {}): ProductContent => ({
  name: "Manta de alpaca",
  description: "",
  story: "",
  locale: "es",
  categoryId: null,
  craftId: null,
  techniqueIds: [],
  materialIds: [],
  regionId: null,
  locality: "",
  community: "",
  price: null,
  availability: "ready_to_ship",
  stock: null,
  leadTimeMinDays: null,
  leadTimeMaxDays: null,
  ...overrides,
});

const complete = (overrides: Partial<ProductContent> = {}) =>
  draft({
    description: "Manta tejida a mano en telar de pedal con fibra de alpaca.",
    categoryId: generateId(),
    price: { amount: 45000, currency: "PEN" },
    stock: 3,
    ...overrides,
  });

const image = () => ({
  id: generateId(),
  storageKey: `products/x/${generateId()}.png`,
  contentType: "image/png" as const,
  byteSize: 1000,
  width: 800,
  height: 600,
  altText: " Manta  doblada ",
});

const issues = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(InvalidProductError);
    return (e as InvalidProductError).issues;
  }
  throw new Error("se esperaba InvalidProductError");
};
const stateError = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ProductStateError);
    return e as ProductStateError;
  }
  throw new Error("se esperaba ProductStateError");
};

describe("normalizeProductContent", () => {
  test("un borrador solo necesita nombre", () => {
    expect(normalizeProductContent(draft({ name: "  Manta   roja " })).name).toBe("Manta roja");
  });

  test("informa de todos los problemas", () => {
    expect(
      issues(() =>
        normalizeProductContent(
          draft({
            name: "",
            description: "x".repeat(L.descriptionMax + 1),
            locale: "spanish",
            categoryId: "x",
            materialIds: Array.from({ length: L.materialsMax + 1 }, generateId),
            price: { amount: 10.5, currency: "PEN" },
            stock: -1,
          }),
        ),
      ),
    ).toEqual([
      { field: "name", code: "required" },
      { field: "description", code: "too_long", limit: L.descriptionMax },
      { field: "locale", code: "invalid" },
      { field: "categoryId", code: "invalid" },
      { field: "materialIds", code: "too_many", limit: L.materialsMax },
      { field: "price", code: "invalid" },
      { field: "stock", code: "invalid" },
    ]);
  });

  test("moneda no admitida y precio excesivo", () => {
    expect(
      issues(() =>
        normalizeProductContent(draft({ price: { amount: 100, currency: "XXX" as never } })),
      ),
    ).toEqual([{ field: "price", code: "unsupported_currency" }]);
    expect(
      issues(() =>
        normalizeProductContent(draft({ price: { amount: L.priceMinorMax + 1, currency: "USD" } })),
      ),
    ).toEqual([{ field: "price", code: "too_large", limit: L.priceMinorMax }]);
  });

  test("cada modo descarta los datos del otro; un solo extremo del plazo lo hace exacto", () => {
    const ready = normalizeProductContent(draft({ stock: 2, leadTimeMinDays: 5 }));
    expect([ready.stock, ready.leadTimeMinDays]).toEqual([2, null]);
    const made = normalizeProductContent(
      draft({ availability: "made_to_order", stock: 2, leadTimeMaxDays: 14 }),
    );
    expect([made.stock, made.leadTimeMinDays, made.leadTimeMaxDays]).toEqual([null, 14, 14]);
    expect(
      issues(() =>
        normalizeProductContent(
          draft({ availability: "made_to_order", leadTimeMinDays: 20, leadTimeMaxDays: 5 }),
        ),
      ),
    ).toEqual([{ field: "leadTime", code: "invalid" }]);
    expect(
      issues(() =>
        normalizeProductContent(draft({ availability: "made_to_order", leadTimeMinDays: 400 })),
      ),
    ).toEqual([{ field: "leadTime", code: "invalid", limit: L.leadTimeMaxDays }]);
  });
});

describe("Product", () => {
  test("se crea como borrador sin fotos", () => {
    const p = Product.create({ artisanProfileId: profileId, content: draft(), now });
    expect(p.status).toBe("draft");
    expect(p.id).toMatch(UUID_V7_PATTERN);
    expect(p.missingForPublication).toEqual([
      "description",
      "categoryId",
      "price",
      "stock",
      "images",
    ]);
    expect(() => Product.create({ artisanProfileId: "x", content: draft(), now })).toThrow();
  });

  test("publicar exige ficha completa, fotos y el perfil del artesano publicado", () => {
    const p = Product.create({ artisanProfileId: profileId, content: complete(), now });
    expect(stateError(() => p.publish({ artisanPublished: false, now })).missing).toEqual([
      "images",
      "artisanProfile",
    ]);
    const withImage = p.addImage(image(), now);
    expect(stateError(() => withImage.publish({ artisanPublished: false, now })).missing).toEqual([
      "artisanProfile",
    ]);
    const published = withImage.publish({ artisanPublished: true, now: later });
    expect(published.toProps()).toMatchObject({ status: "published", publishedAt: later });
    expect(published.publish({ artisanPublished: true, now })).toBe(published);
  });

  test("en stock hace falta al menos una unidad para publicar; ya publicado puede agotarse", () => {
    const p = Product.create({
      artisanProfileId: profileId,
      content: complete({ stock: 0 }),
      now,
    }).addImage(image(), now);
    expect(stateError(() => p.publish({ artisanPublished: true, now })).missing).toEqual(["stock"]);
    const published = p
      .withContent(complete({ stock: 1 }), now)
      .publish({ artisanPublished: true, now });
    expect(published.withContent(complete({ stock: 0 }), later).content.stock).toBe(0);
  });

  test("bajo pedido exige plazo de producción", () => {
    const p = Product.create({
      artisanProfileId: profileId,
      content: complete({ availability: "made_to_order" }),
      now,
    }).addImage(image(), now);
    expect(stateError(() => p.publish({ artisanPublished: true, now })).missing).toEqual([
      "leadTime",
    ]);
    const ok = p
      .withContent(
        complete({ availability: "made_to_order", leadTimeMinDays: 10, leadTimeMaxDays: 20 }),
        now,
      )
      .publish({ artisanPublished: true, now });
    expect(ok.status).toBe("published");
  });

  test("un publicado no puede quedar incompleto: ni sin precio ni sin fotos", () => {
    const img = image();
    const published = Product.create({ artisanProfileId: profileId, content: complete(), now })
      .addImage(img, now)
      .publish({ artisanPublished: true, now });
    expect(
      stateError(() => published.withContent(complete({ price: null }), later)).missing,
    ).toEqual(["price"]);
    expect(stateError(() => published.removeImage(img.id, later)).missing).toEqual(["images"]);
  });

  test("galería: máximo de fotos, orden, texto alternativo y posiciones compactas", () => {
    let p = Product.create({ artisanProfileId: profileId, content: draft(), now });
    const imgs = Array.from({ length: L.imagesMax }, image);
    for (const i of imgs) p = p.addImage(i, now);
    expect(issues(() => p.addImage(image(), now))).toEqual([
      { field: "images", code: "too_many", limit: L.imagesMax },
    ]);
    expect(p.images[0]?.altText).toBe("Manta doblada");
    const reversed = [...imgs].reverse().map((i) => i.id);
    const reordered = p.reorderImages(reversed, now);
    expect(reordered.images.map((i) => i.id)).toEqual(reversed);
    expect(reordered.images.map((i) => i.position)).toEqual(imgs.map((_, n) => n));
    expect(issues(() => p.reorderImages(reversed.slice(1), now))).toEqual([
      { field: "images", code: "invalid" },
    ]);
    expect(issues(() => p.reorderImages([...reversed.slice(1), generateId()], now))).toEqual([
      { field: "images", code: "invalid" },
    ]);
    const removed = reordered.removeImage(reversed[0]!, now);
    expect(removed.images.map((i) => i.position)).toEqual(imgs.slice(1).map((_, n) => n));
    expect(removed.updateImageAlt(reversed[1]!, "  Detalle ", now).images[0]?.altText).toBe(
      "Detalle",
    );
    expect(
      issues(() => removed.updateImageAlt(reversed[1]!, "x".repeat(L.altTextMax + 1), now)),
    ).toEqual([{ field: "altText", code: "too_long", limit: L.altTextMax }]);
  });

  test("archivar, recuperar como borrador y retirar", () => {
    const published = Product.create({ artisanProfileId: profileId, content: complete(), now })
      .addImage(image(), now)
      .publish({ artisanPublished: true, now });
    const archived = published.archive(later);
    expect(archived.toProps()).toMatchObject({
      status: "archived",
      archivedAt: later,
      publishedAt: null,
    });
    expect(stateError(() => archived.publish({ artisanPublished: true, now })).code).toBe(
      "already_archived",
    );
    expect(stateError(() => archived.archive(now)).code).toBe("already_archived");
    expect(archived.restoreFromArchive(now).toProps()).toMatchObject({
      status: "draft",
      archivedAt: null,
    });
    expect(published.unpublish(now).status).toBe("draft");
    expect(stateError(() => archived.unpublish(now)).code).toBe("not_published");
  });

  test("texto de búsqueda y restore", () => {
    const p = Product.create({
      artisanProfileId: profileId,
      content: complete({ name: "Cántaro de Pucará", description: "Cerámica   VIDRIADA" }),
      now,
    });
    expect(p.searchText).toBe("cantaro de pucara ceramica vidriada");
    expect(Product.restore(p.toProps()).toProps()).toEqual(p.toProps());
    expect(() => Product.restore({ ...p.toProps(), status: "sold" as never })).toThrow("Estado");
  });
});
