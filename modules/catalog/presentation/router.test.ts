import { beforeEach, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { makeCatalog } from "../application/products";
import {
  draftContent,
  FakeArtisans,
  fakeTaxonomy,
  InMemoryMediaStorage,
  InMemoryProductRepository,
} from "../application/testing";
import { makePng } from "../testing/images";
import { parseCatalogQuery, parseProductInput } from "./input";
import { createCatalogRouter, MEDIA_CACHE_CONTROL, PUBLIC_CACHE_CONTROL } from "./router";

const ACCOUNTS = {
  rosa: { id: "acc-rosa", emailVerified: true },
  juan: { id: "acc-juan", emailVerified: true },
  nadie: { id: "acc-nadie", emailVerified: true },
} as const;

let tax: ReturnType<typeof fakeTaxonomy>;
let artisans: FakeArtisans;
let router: ReturnType<typeof createCatalogRouter>;

beforeEach(() => {
  tax = fakeTaxonomy();
  artisans = new FakeArtisans();
  artisans.add(ACCOUNTS.rosa.id, "published", "Rosa Quispe");
  artisans.add(ACCOUNTS.juan.id, "draft", "Juan Mamani");
  const catalog = makeCatalog({
    repository: new InMemoryProductRepository(),
    storage: new InMemoryMediaStorage(),
    artisans,
    taxonomy: tax.reader,
    clock: { now: () => new Date() },
    mediaBaseUrl: "/api/catalog/media",
  });
  router = createCatalogRouter({
    catalog,
    resolveAccount: async (req) =>
      ACCOUNTS[req.headers.get("x-test-account") as keyof typeof ACCOUNTS] ?? null,
  });
});

type As = keyof typeof ACCOUNTS;
const call = async (
  method: string,
  path: string,
  options: {
    as?: As;
    body?: unknown;
    raw?: string;
    form?: FormData;
    headers?: Record<string, string>;
  } = {},
) => {
  const headers: Record<string, string> = { ...options.headers };
  if (options.as) headers["x-test-account"] = options.as;
  if (options.body !== undefined || options.raw !== undefined)
    headers["content-type"] = "application/json";
  const res = await router.request(path, {
    method,
    headers,
    body:
      options.form ??
      options.raw ??
      (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
  const type = res.headers.get("content-type") ?? "";
  return { res, json: (type.includes("json") ? await res.json() : null) as any };
};

const complete = () => ({
  name: "Cántaro de Pucará",
  description: "Cántaro vidriado modelado a mano con arcilla de la zona.",
  categoryId: tax.terms.vajilla.id,
  craftId: tax.terms.ceramica.id,
  techniqueIds: [tax.terms.torno.id],
  materialIds: [tax.terms.arcilla.id],
  regionId: tax.terms.puno.id,
  price: { amount: 18000, currency: "PEN" },
  availability: "ready_to_ship",
  stock: 3,
});

const upload = (as: As, productId: string, bytes = makePng(400, 300), altText = "Vista") => {
  const form = new FormData();
  form.set("file", new File([bytes as Uint8Array<ArrayBuffer>], "foto.png", { type: "image/png" }));
  form.set("altText", altText);
  return call("POST", `/me/products/${productId}/images`, { as, form });
};

async function publishedProduct() {
  const { json } = await call("POST", "/me/products", { as: "rosa", body: complete() });
  await upload("rosa", json.product.id);
  return (await call("POST", `/me/products/${json.product.id}/publication`, { as: "rosa" })).json
    .product;
}

describe("rutas del artesano", () => {
  test("sin sesión: 401 sin caché en todas", async () => {
    const id = generateId();
    for (const [method, path] of [
      ["GET", "/me/products"],
      ["POST", "/me/products"],
      ["GET", `/me/products/${id}`],
      ["PUT", `/me/products/${id}`],
      ["POST", `/me/products/${id}/publication`],
      ["DELETE", `/me/products/${id}/publication`],
      ["POST", `/me/products/${id}/archive`],
      ["DELETE", `/me/products/${id}/archive`],
      ["POST", `/me/products/${id}/images`],
      ["PUT", `/me/products/${id}/images/order`],
      ["PUT", `/me/products/${id}/images/${id}`],
      ["DELETE", `/me/products/${id}/images/${id}`],
    ] as const) {
      const { res, json } = await call(method, path);
      expect([method, path, res.status]).toEqual([method, path, 401]);
      expect(json).toEqual({ error: "unauthorized" });
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  test("sin perfil de artesano: 409 artisan_profile_required", async () => {
    const { res, json } = await call("POST", "/me/products", {
      as: "nadie",
      body: { name: "Manta" },
    });
    expect([res.status, json.error]).toEqual([409, "artisan_profile_required"]);
  });

  test("crear, editar, validar y cuerpos mal formados", async () => {
    const created = await call("POST", "/me/products", { as: "rosa", body: { name: "Manta" } });
    expect(created.res.status).toBe(201);
    expect(created.json.product).toMatchObject({ status: "draft", content: { name: "Manta" } });
    const id = created.json.product.id;
    const updated = await call("PUT", `/me/products/${id}`, { as: "rosa", body: complete() });
    expect(updated.json.product.display.category.name).toBe("Vajilla y cocina");
    expect(updated.json.product.missingForPublication).toEqual(["images"]);
    const invalid = await call("PUT", `/me/products/${id}`, {
      as: "rosa",
      body: { ...complete(), price: { amount: 100, currency: "XYZ" } },
    });
    expect([invalid.res.status, invalid.json.issues]).toEqual([
      400,
      [{ field: "price", code: "unsupported_currency" }],
    ]);
    for (const body of [{}, { name: 5 }, { name: "x", price: "12.50" }, { name: "x", stock: "3" }])
      expect((await call("POST", "/me/products", { as: "rosa", body })).json.error).toBe(
        "invalid_body",
      );
    expect((await call("POST", "/me/products", { as: "rosa", raw: "{" })).res.status).toBe(400);
    const big = await call("POST", "/me/products", {
      as: "rosa",
      raw: JSON.stringify({ name: "x".repeat(70_000) }),
    });
    expect(big.res.status).toBe(413);
    const list = await call("GET", "/me/products", { as: "rosa" });
    expect(list.json.products.map((p: { id: string }) => p.id)).toEqual([id]);
  });

  test("otro artesano recibe 404 en todo lo del producto ajeno", async () => {
    const { json } = await call("POST", "/me/products", { as: "rosa", body: complete() });
    const id = json.product.id;
    const image = (await upload("rosa", id)).json.product.display.images[0].id;
    for (const [method, path, body] of [
      ["GET", `/me/products/${id}`],
      ["PUT", `/me/products/${id}`, { name: "Robado" }],
      ["POST", `/me/products/${id}/publication`],
      ["POST", `/me/products/${id}/archive`],
      ["PUT", `/me/products/${id}/images/order`, { imageIds: [image] }],
      ["PUT", `/me/products/${id}/images/${image}`, { altText: "x" }],
      ["DELETE", `/me/products/${id}/images/${image}`],
    ] as const) {
      const r = await call(method, path, { as: "juan", body });
      expect([path, r.res.status, r.json.error]).toEqual([path, 404, "product_not_found"]);
    }
    expect((await upload("juan", id)).res.status).toBe(404);
    expect(
      (await call("GET", `/me/products/${id}`, { as: "rosa" })).json.product.content.name,
    ).toBe("Cántaro de Pucará");
  });

  test("publicar: 422 con lo que falta, incluido el perfil del artesano", async () => {
    const { json } = await call("POST", "/me/products", { as: "juan", body: complete() });
    const r = await call("POST", `/me/products/${json.product.id}/publication`, { as: "juan" });
    expect([r.res.status, r.json]).toEqual([
      422,
      { error: "product_incomplete", missing: ["images", "artisanProfile"] },
    ]);
  });

  test("estados: publicar, retirar, archivar, recuperar y transiciones inválidas", async () => {
    const product = await publishedProduct();
    expect(product.status).toBe("published");
    const path = `/me/products/${product.id}`;
    expect((await call("POST", `${path}/archive`, { as: "rosa" })).json.product.status).toBe(
      "archived",
    );
    const again = await call("POST", `${path}/publication`, { as: "rosa" });
    expect([again.res.status, again.json]).toEqual([
      409,
      { error: "product_state", code: "already_archived" },
    ]);
    expect((await call("DELETE", `${path}/archive`, { as: "rosa" })).json.product.status).toBe(
      "draft",
    );
    const unpublish = await call("DELETE", `${path}/publication`, { as: "rosa" });
    expect([unpublish.res.status, unpublish.json.code]).toEqual([409, "not_published"]);
  });

  test("fotos: subir, rechazar no-imágenes, reordenar, texto alternativo y quitar", async () => {
    const { json } = await call("POST", "/me/products", { as: "rosa", body: { name: "Manta" } });
    const id = json.product.id;
    const bad = await upload("rosa", id, new TextEncoder().encode("<svg onload=alert(1)>"));
    expect([bad.res.status, bad.json.issues]).toEqual([
      400,
      [{ field: "images", code: "invalid" }],
    ]);
    const noFile = await call("POST", `/me/products/${id}/images`, {
      as: "rosa",
      form: new FormData(),
    });
    expect(noFile.json.error).toBe("invalid_body");
    await upload("rosa", id, makePng(300, 300), "a");
    const two = await upload("rosa", id, makePng(300, 300), "b");
    expect(two.res.status).toBe(201);
    const [a, b] = two.json.product.display.images;
    const order = await call("PUT", `/me/products/${id}/images/order`, {
      as: "rosa",
      body: { imageIds: [b.id, a.id] },
    });
    expect(order.json.product.display.images.map((i: { altText: string }) => i.altText)).toEqual([
      "b",
      "a",
    ]);
    const alt = await call("PUT", `/me/products/${id}/images/${a.id}`, {
      as: "rosa",
      body: { altText: "Detalle" },
    });
    expect(alt.json.product.display.images[1].altText).toBe("Detalle");
    const removed = await call("DELETE", `/me/products/${id}/images/${b.id}`, { as: "rosa" });
    expect(removed.json.product.display.images).toHaveLength(1);
  });
});

describe("rutas públicas", () => {
  test("catálogo y detalle: solo publicados, caché revalidable con ETag", async () => {
    const product = await publishedProduct();
    await call("POST", "/me/products", { as: "rosa", body: { name: "Borrador" } });
    const list = await call("GET", "/products");
    expect(list.res.headers.get("cache-control")).toBe(PUBLIC_CACHE_CONTROL);
    expect(list.json.products.map((p: { name: string }) => p.name)).toEqual(["Cántaro de Pucará"]);
    expect(list.json.products[0].artisan.displayName).toBe("Rosa Quispe");
    const etag = list.res.headers.get("etag")!;
    expect(
      (await call("GET", "/products", { headers: { "if-none-match": etag } })).res.status,
    ).toBe(304);

    const detail = await call("GET", `/products/${product.id}`);
    expect(detail.json.product).toMatchObject({
      name: "Cántaro de Pucará",
      artisan: { displayName: "Rosa Quispe" },
    });
    expect((await call("GET", `/products/${generateId()}`)).res.status).toBe(404);
    expect((await call("GET", "/products/x")).json.error).toBe("product_not_found");
  });

  test("filtros y búsqueda por la URL", async () => {
    await publishedProduct();
    const names = async (qs: string) =>
      (await call("GET", `/products?${qs}`)).json.products.map((p: { name: string }) => p.name);
    expect(
      await names(`categoryId=${tax.terms.vajilla.id}&materialId=${tax.terms.arcilla.id}`),
    ).toEqual(["Cántaro de Pucará"]);
    expect(await names(`techniqueId=${tax.terms.telar.id}`)).toEqual([]);
    expect(await names(`regionId=${tax.terms.puno.id}&availability=ready_to_ship`)).toHaveLength(1);
    expect(await names("availability=made_to_order")).toEqual([]);
    expect(await names("q=pucara")).toEqual(["Cántaro de Pucará"]);
    expect(await names("q=manta")).toEqual([]);
    expect(await names("categoryId=&q=")).toHaveLength(1);
    expect((await call("GET", "/products?page=abc")).json.page).toBe(1);
  });

  test("imágenes: tipo del archivo, caché inmutable, nosniff y 404 para claves no válidas", async () => {
    const product = await publishedProduct();
    const url: string = product.display.images[0].url;
    const res = await router.request(url.replace("/api/catalog", ""));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe(MEDIA_CACHE_CONTROL);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await res.arrayBuffer()).slice(1, 4)).toEqual(
      new TextEncoder().encode("PNG"),
    );
    for (const path of [
      `/media/products/${product.id}/${generateId()}.png`,
      `/media/products/${product.id}/..%2F..%2Fsecret.png`,
      "/media/products/x/y.png",
    ])
      expect((await router.request(path)).status).toBe(404);
  });
});

test("parseProductInput y parseCatalogQuery solo comprueban forma", () => {
  expect(parseProductInput({ name: "Manta" })).toMatchObject({
    name: "Manta",
    locale: "es",
    availability: "ready_to_ship",
    price: null,
    stock: null,
  });
  expect(parseProductInput({ name: "Manta", techniqueIds: "x" })).toBeNull();
  expect(parseProductInput([])).toBeNull();
  expect(parseCatalogQuery({ q: "", page: "2", availability: "made_to_order" })).toMatchObject({
    q: undefined,
    page: 2,
    availability: "made_to_order",
  });
  expect(draftContent().name).toBe("Cántaro de Pucará");
});
