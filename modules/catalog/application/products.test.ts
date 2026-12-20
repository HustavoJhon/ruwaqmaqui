import { beforeEach, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { InvalidProductError, ProductStateError } from "../domain/product";
import type { ProductContent } from "../domain/rules";
import { makeJpegHeader, makePng } from "../testing/images";
import { ArtisanProfileRequiredError, ProductNotFoundError } from "./ports";
import { makeCatalog, MEDIA_KEY, PAGE_SIZE, searchWords } from "./products";
import {
  draftContent,
  FakeArtisans,
  fakeTaxonomy,
  InMemoryMediaStorage,
  InMemoryProductRepository,
} from "./testing";

const rosa = { id: "acc-rosa", emailVerified: true };
const juan = { id: "acc-juan", emailVerified: true };
const nadie = { id: "acc-sin-perfil", emailVerified: true };

let repo: InMemoryProductRepository;
let storage: InMemoryMediaStorage;
let artisans: FakeArtisans;
let tax: ReturnType<typeof fakeTaxonomy>;
let catalog: ReturnType<typeof makeCatalog>;
let rosaProfile: string;
let juanProfile: string;
let tick = 0;

beforeEach(() => {
  repo = new InMemoryProductRepository();
  storage = new InMemoryMediaStorage();
  artisans = new FakeArtisans();
  tax = fakeTaxonomy();
  rosaProfile = artisans.add(rosa.id, "published", "Rosa Quispe");
  juanProfile = artisans.add(juan.id, "draft", "Juan Mamani");
  tick = 0;
  catalog = makeCatalog({
    repository: repo,
    storage,
    artisans,
    taxonomy: tax.reader,
    clock: { now: () => new Date(Date.UTC(2026, 11, 21, 10, 0, tick++)) },
    mediaBaseUrl: "/api/catalog/media",
  });
});

const complete = (overrides: Partial<ProductContent> = {}) =>
  draftContent({
    description: "Cántaro vidriado modelado a mano con arcilla de la zona.",
    categoryId: tax.terms.vajilla.id,
    craftId: tax.terms.ceramica.id,
    techniqueIds: [tax.terms.torno.id],
    materialIds: [tax.terms.arcilla.id],
    regionId: tax.terms.puno.id,
    price: { amount: 18000, currency: "PEN" },
    stock: 4,
    ...overrides,
  });

const fail = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (e) {
    return e as Error;
  }
  throw new Error("se esperaba un error");
};

async function publishedProduct(overrides: Partial<ProductContent> = {}, account = rosa) {
  const p = await catalog.createProduct(account, complete(overrides));
  await catalog.addImage(account, p.id, makePng(640, 480), "Vista frontal");
  return catalog.publishProduct(account, p.id);
}

describe("administración del artesano", () => {
  test("crear exige perfil de artesano; el producto queda en borrador y asociado al perfil", async () => {
    expect(await fail(catalog.createProduct(nadie, draftContent()))).toBeInstanceOf(
      ArtisanProfileRequiredError,
    );
    const p = await catalog.createProduct(rosa, draftContent());
    expect(p.status).toBe("draft");
    expect(repo.rows.get(p.id)?.artisanProfileId).toBe(rosaProfile);
    expect(p.missingForPublication).toEqual([
      "description",
      "categoryId",
      "price",
      "stock",
      "images",
    ]);
    expect((await catalog.listOwnProducts(rosa)).map((s) => s.id)).toEqual([p.id]);
    expect(await catalog.listOwnProducts(juan)).toEqual([]);
  });

  test("valida contra la taxonomía: términos inexistentes y técnicas de otro oficio", async () => {
    const error = await fail(
      catalog.createProduct(
        rosa,
        draftContent({
          categoryId: generateId(),
          craftId: tax.terms.ceramica.id,
          techniqueIds: [tax.terms.telar.id],
          materialIds: [generateId()],
          regionId: generateId(),
        }),
      ),
    );
    expect((error as InvalidProductError).issues).toEqual([
      { field: "categoryId", code: "unknown_term" },
      { field: "techniqueIds", code: "not_in_craft" },
      { field: "materialIds", code: "unknown_term" },
      { field: "regionId", code: "unknown_term" },
    ]);
    expect(repo.rows.size).toBe(0);
  });

  test("otra cuenta no puede leer, editar, publicar, archivar ni tocar las fotos de un producto ajeno", async () => {
    const p = await catalog.createProduct(rosa, complete());
    const withImage = await catalog.addImage(rosa, p.id, makePng(300, 300), "");
    const imageId = withImage.display.images[0]!.id;
    for (const action of [
      catalog.getOwnProduct(juan, p.id),
      catalog.updateProduct(juan, p.id, complete({ name: "Intruso" })),
      catalog.publishProduct(juan, p.id),
      catalog.archiveProduct(juan, p.id),
      catalog.addImage(juan, p.id, makePng(300, 300), ""),
      catalog.removeImage(juan, p.id, imageId),
      catalog.updateImage(juan, p.id, imageId, "x"),
      catalog.reorderImages(juan, p.id, [imageId]),
    ])
      expect(await fail(action)).toBeInstanceOf(ProductNotFoundError);
    const after = await catalog.getOwnProduct(rosa, p.id);
    expect(after.content.name).toBe("Cántaro de Pucará");
    expect(after.display.images).toHaveLength(1);
    expect(storage.files.size).toBe(1);
  });

  test("un ID mal formado o inexistente es 'no encontrado'", async () => {
    expect(await fail(catalog.getOwnProduct(rosa, "x"))).toBeInstanceOf(ProductNotFoundError);
    expect(await fail(catalog.getOwnProduct(rosa, generateId()))).toBeInstanceOf(
      ProductNotFoundError,
    );
  });

  test("publicar exige el perfil del artesano publicado", async () => {
    const p = await catalog.createProduct(juan, complete());
    await catalog.addImage(juan, p.id, makePng(400, 400), "");
    const error = await fail(catalog.publishProduct(juan, p.id));
    expect((error as ProductStateError).missing).toEqual(["artisanProfile"]);
    expect((await catalog.getOwnProduct(juan, p.id)).artisanPublished).toBe(false);
    artisans.setStatus(juanProfile, "published");
    expect((await catalog.publishProduct(juan, p.id)).status).toBe("published");
  });

  test("ciclo: publicar, retirar, archivar y recuperar", async () => {
    const p = await publishedProduct();
    expect(p.status).toBe("published");
    expect((await catalog.unpublishProduct(rosa, p.id)).status).toBe("draft");
    expect((await catalog.archiveProduct(rosa, p.id)).status).toBe("archived");
    expect((await fail(catalog.publishProduct(rosa, p.id))) as ProductStateError).toMatchObject({
      code: "already_archived",
    });
    expect((await catalog.restoreProduct(rosa, p.id)).status).toBe("draft");
  });
});

describe("fotos", () => {
  test("se guardan con tipo y tamaño leídos del archivo, bajo una clave segura", async () => {
    const p = await catalog.createProduct(rosa, draftContent());
    const v = await catalog.addImage(rosa, p.id, makeJpegHeader(1200, 900), " Detalle ");
    const [img] = v.display.images;
    expect(img).toMatchObject({ width: 1200, height: 900, altText: "Detalle" });
    expect(img!.url).toStartWith("/api/catalog/media/products/");
    const key = img!.url.replace("/api/catalog/media/", "");
    expect(key).toMatch(MEDIA_KEY);
    expect(key.endsWith(".jpg")).toBe(true);
    expect((await catalog.getMedia(key))?.contentType).toBe("image/jpeg");
  });

  test("rechaza lo que no es imagen, demasiado pequeña o demasiado pesada", async () => {
    const p = await catalog.createProduct(rosa, draftContent());
    const issues = async (bytes: Uint8Array) =>
      ((await fail(catalog.addImage(rosa, p.id, bytes, ""))) as InvalidProductError).issues;
    expect(await issues(new TextEncoder().encode("<svg/>"))).toEqual([
      { field: "images", code: "invalid" },
    ]);
    expect(await issues(makePng(100, 600))).toEqual([
      { field: "images", code: "too_small", limit: 200 },
    ]);
    expect(await issues(new Uint8Array(5 * 1024 * 1024 + 1))).toEqual([
      { field: "images", code: "too_large", limit: 5 * 1024 * 1024 },
    ]);
    expect(storage.files.size).toBe(0);
  });

  test("si la base falla al guardar, el archivo se borra", async () => {
    const p = await catalog.createProduct(rosa, draftContent());
    repo.update = async () => {
      throw new Error("base caída");
    };
    expect((await fail(catalog.addImage(rosa, p.id, makePng(300, 300), ""))).message).toBe(
      "base caída",
    );
    expect(storage.files.size).toBe(0);
  });

  test("quitar una foto borra el archivo; reordenar y editar el texto alternativo", async () => {
    const p = await catalog.createProduct(rosa, draftContent());
    await catalog.addImage(rosa, p.id, makePng(300, 300), "a");
    const v = await catalog.addImage(rosa, p.id, makePng(300, 300), "b");
    const [a, b] = v.display.images;
    const reordered = await catalog.reorderImages(rosa, p.id, [b!.id, a!.id]);
    expect(reordered.display.images.map((i) => i.altText)).toEqual(["b", "a"]);
    expect(
      (await catalog.updateImage(rosa, p.id, a!.id, "Vista lateral")).display.images[1]?.altText,
    ).toBe("Vista lateral");
    const removed = await catalog.removeImage(rosa, p.id, b!.id);
    expect(removed.display.images.map((i) => i.id)).toEqual([a!.id]);
    expect(storage.files.size).toBe(1);
    expect(await fail(catalog.removeImage(rosa, p.id, b!.id))).toBeInstanceOf(ProductNotFoundError);
  });
});

describe("catálogo público", () => {
  test("solo publicados de artesanos publicados; borradores y archivados nunca", async () => {
    const pub = await publishedProduct();
    const draft = await catalog.createProduct(rosa, complete({ name: "Borrador" }));
    const archived = await publishedProduct({ name: "Archivado" });
    await catalog.archiveProduct(rosa, archived.id);
    const names = async () => (await catalog.searchCatalog()).products.map((p) => p.name);
    expect(await names()).toEqual(["Cántaro de Pucará"]);
    expect(await catalog.getPublicProduct(draft.id)).toBeNull();
    expect(await catalog.getPublicProduct(archived.id)).toBeNull();

    const detail = await catalog.getPublicProduct(pub.id);
    expect(detail).toMatchObject({
      name: "Cántaro de Pucará",
      artisan: { id: rosaProfile, displayName: "Rosa Quispe" },
      category: { name: "Vajilla y cocina" },
      techniques: [{ name: "Torno" }],
      price: { amount: 18000, currency: "PEN" },
    });
    expect(JSON.stringify(detail)).not.toContain("acc-rosa");
    expect(JSON.stringify(detail)).not.toContain("storageKey");

    // Si el artesano despublica su perfil, sus productos desaparecen.
    artisans.setStatus(rosaProfile, "draft");
    expect(await names()).toEqual([]);
    expect(await catalog.getPublicProduct(pub.id)).toBeNull();
  });

  test("filtros por categoría, material, técnica, región, disponibilidad y artesano", async () => {
    artisans.setStatus(juanProfile, "published");
    await publishedProduct();
    await publishedProduct(
      {
        name: "Manta de alpaca",
        categoryId: tax.terms.hogar.id,
        craftId: tax.terms.textileria.id,
        techniqueIds: [tax.terms.telar.id],
        materialIds: [tax.terms.alpaca.id],
        regionId: tax.terms.cusco.id,
        availability: "made_to_order",
        leadTimeMinDays: 15,
        leadTimeMaxDays: 30,
      },
      juan,
    );
    const names = async (q: Parameters<typeof catalog.searchCatalog>[0]) =>
      (await catalog.searchCatalog(q)).products.map((p) => p.name).sort();
    expect(await names({})).toEqual(["Cántaro de Pucará", "Manta de alpaca"]);
    expect(await names({ categoryId: tax.terms.hogar.id })).toEqual(["Manta de alpaca"]);
    expect(await names({ materialId: tax.terms.arcilla.id })).toEqual(["Cántaro de Pucará"]);
    expect(await names({ techniqueId: tax.terms.telar.id })).toEqual(["Manta de alpaca"]);
    expect(await names({ regionId: tax.terms.puno.id })).toEqual(["Cántaro de Pucará"]);
    expect(await names({ craftId: tax.terms.textileria.id })).toEqual(["Manta de alpaca"]);
    expect(await names({ availability: "made_to_order" })).toEqual(["Manta de alpaca"]);
    expect(await names({ artisanId: juanProfile })).toEqual(["Manta de alpaca"]);
    expect(await names({ categoryId: "x" })).toEqual([]);
    expect(await names({ availability: "preorder" as never })).toEqual([]);
    const manta = (await catalog.searchCatalog({ artisanId: juanProfile })).products[0]!;
    expect(manta).toMatchObject({ inStock: true, leadTime: { minDays: 15, maxDays: 30 } });
    expect(manta.image?.url).toStartWith("/api/catalog/media/");
  });

  test("búsqueda por nombre y descripción, sin tildes ni mayúsculas, todas las palabras", async () => {
    await publishedProduct();
    await publishedProduct({
      name: "Plato hondo",
      description: "Plato de cerámica para sopa, vidriado en verde.",
    });
    const names = async (q: string) =>
      (await catalog.searchCatalog({ q })).products.map((p) => p.name).sort();
    expect(await names("CANTARO")).toEqual(["Cántaro de Pucará"]);
    expect(await names("vidriado")).toEqual(["Cántaro de Pucará", "Plato hondo"]);
    expect(await names("vidriado sopa")).toEqual(["Plato hondo"]);
    expect(await names("telar")).toEqual([]);
    expect(searchWords("  a  A  %_ ")).toEqual(["a", "%_"]);
  });

  test("páginas de PAGE_SIZE con indicador de más resultados", async () => {
    const p = await catalog.createProduct(rosa, complete());
    await catalog.addImage(rosa, p.id, makePng(300, 300), "");
    const base = repo.rows.get(p.id)!;
    for (let i = 0; i < PAGE_SIZE + 2; i++) {
      const copy = base.withContent(complete({ name: `Pieza ${i}` }), new Date()).publish({
        artisanPublished: true,
        now: new Date(Date.UTC(2026, 0, 1, 0, i)),
      });
      repo.rows.set(generateId(), Object.assign(Object.create(Object.getPrototypeOf(copy)), copy));
    }
    const first = await catalog.searchCatalog({ page: 1 });
    const second = await catalog.searchCatalog({ page: 2 });
    expect([first.products.length, first.hasMore]).toEqual([PAGE_SIZE, true]);
    expect([second.products.length, second.hasMore, second.page]).toEqual([2, false, 2]);
    expect((await catalog.searchCatalog({ page: -3 })).page).toBe(1);
  });
});
