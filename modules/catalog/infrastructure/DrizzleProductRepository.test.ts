// Persistencia real en PostgreSQL (TEST_DATABASE_URL), cada prueba en una transacción revertida.
import { afterAll, describe, expect, test } from "bun:test";
import { generateId } from "@ruwaqmaqui/core";
import { artisanProfiles } from "@ruwaqmaqui/db/schema/artisan-identity";
import { Product, type ProductImage } from "../domain/product";
import type { ProductContent } from "../domain/rules";
import { draftContent } from "../application/testing";
import { DrizzleProductRepository } from "./DrizzleProductRepository";
import { createAccount, inRollback, openTestDb, testUrl } from "./test-db";
import type { Database } from "./database";

const now = new Date("2026-12-21T10:00:00Z");
const category = generateId();
const material = generateId();
const technique = generateId();
const region = generateId();

const complete = (overrides: Partial<ProductContent> = {}) =>
  draftContent({
    description: "Cántaro vidriado modelado a mano con arcilla de Pucará.",
    categoryId: category,
    materialIds: [material],
    techniqueIds: [technique],
    regionId: region,
    price: { amount: 18050, currency: "PEN" },
    stock: 2,
    ...overrides,
  });

const image = (productId: string): Omit<ProductImage, "position"> => {
  const id = generateId();
  return {
    id,
    storageKey: `products/${productId}/${id}.png`,
    contentType: "image/png",
    byteSize: 1234,
    width: 800,
    height: 600,
    altText: "Vista",
  };
};

async function profile(tx: Database, tag: string) {
  const accountId = await createAccount(tx, tag);
  const id = generateId();
  await tx.insert(artisanProfiles).values({ id, accountId, displayName: tag, locale: "es" });
  return id;
}

async function published(
  repo: DrizzleProductRepository,
  profileId: string,
  overrides = {},
  at = now,
) {
  let p = Product.create({ artisanProfileId: profileId, content: complete(overrides), now: at });
  p = p.addImage(image(p.id), at);
  await repo.insert(p);
  const pub = p.publish({ artisanPublished: true, now: at });
  await repo.update(pub);
  return pub;
}

describe.skipIf(!testUrl)("DrizzleProductRepository (PostgreSQL)", () => {
  const { db, close } = openTestDb();
  afterAll(close);

  test("guarda y recupera el producto completo, con precio exacto y galería ordenada", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleProductRepository(tx);
      const owner = await profile(tx, "rosa");
      let p = Product.create({ artisanProfileId: owner, content: complete(), now });
      await repo.insert(p);
      p = p.addImage(image(p.id), now).addImage(image(p.id), now);
      await repo.update(p);
      const ids = p.images.map((i) => i.id);
      p = p.reorderImages([ids[1]!, ids[0]!], now).updateImageAlt(ids[0]!, "Detalle", now);
      await repo.update(p);
      return { saved: p.toProps(), loaded: (await repo.findOwned(p.id, owner))?.toProps(), ids };
    });
    expect(r.loaded).toEqual(r.saved);
    expect(r.loaded?.price).toEqual({ amount: 18050, currency: "PEN" });
    expect(r.loaded?.images.map((i) => i.id)).toEqual([r.ids[1], r.ids[0]]);
    expect(r.loaded?.images[1]?.altText).toBe("Detalle");
  });

  test("quitar una foto la borra de la base", async () => {
    const left = await inRollback(db, async (tx) => {
      const repo = new DrizzleProductRepository(tx);
      const owner = await profile(tx, "rosa");
      let p = Product.create({ artisanProfileId: owner, content: complete(), now });
      p = p.addImage(image(p.id), now).addImage(image(p.id), now);
      await repo.insert(p);
      await repo.update(p.removeImage(p.images[0]!.id, now));
      return (await repo.findOwned(p.id, owner))?.images.map((i) => [i.id, i.position]);
    });
    expect(left).toHaveLength(1);
    expect(left?.[0]?.[1]).toBe(0);
  });

  test("findOwned y update nunca cruzan de artesano", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleProductRepository(tx);
      const rosa = await profile(tx, "rosa");
      const juan = await profile(tx, "juan");
      const p = Product.create({ artisanProfileId: rosa, content: complete(), now });
      await repo.insert(p);
      const hijacked = Product.restore({ ...p.toProps(), artisanProfileId: juan, name: "Robado" });
      const error = await repo.update(hijacked).catch((e: Error) => e.message);
      return {
        asJuan: await repo.findOwned(p.id, juan),
        error,
        name: (await repo.findOwned(p.id, rosa))?.content.name,
        juanList: await repo.listOwned(juan),
      };
    });
    expect(r.asJuan).toBeNull();
    expect(r.error).toContain("de otro artesano");
    expect(r.name).toBe("Cántaro de Pucará");
    expect(r.juanList).toEqual([]);
  });

  test("búsqueda pública: estado, artesanos, filtros, palabras literales y orden", async () => {
    const r = await inRollback(db, async (tx) => {
      const repo = new DrizzleProductRepository(tx);
      const rosa = await profile(tx, "rosa");
      const juan = await profile(tx, "juan");
      const otherMaterial = generateId();
      const a = await published(repo, rosa, {}, new Date("2026-12-01"));
      const b = await published(
        repo,
        rosa,
        {
          name: "Manta 100%_pura",
          description: "Tejida en telar con fibra de alpaca natural.",
          materialIds: [otherMaterial],
          techniqueIds: [],
          regionId: null,
          availability: "made_to_order",
          leadTimeMinDays: 10,
        },
        new Date("2026-12-10"),
      );
      const ofJuan = await published(repo, juan, { name: "Cántaro de Juan" });
      const draft = Product.create({
        artisanProfileId: rosa,
        content: complete({ name: "Borrador" }),
        now,
      });
      await repo.insert(draft);
      await repo.update((await published(repo, rosa, { name: "Archivado" })).archive(now));

      const search = (s: Partial<Parameters<typeof repo.searchPublished>[0]>) =>
        repo
          .searchPublished({ words: [], artisanIds: [rosa], limit: 10, offset: 0, ...s })
          .then((list) => list.map((p) => p.content.name));
      return {
        all: await search({}),
        bothArtisans: (await search({ artisanIds: [rosa, juan] })).length,
        none: await search({ artisanIds: [] }),
        byCategory: await search({ categoryId: category }),
        byMaterial: await search({ materialId: material }),
        byOtherMaterial: await search({ materialId: otherMaterial }),
        byTechnique: await search({ techniqueId: technique }),
        byRegion: await search({ regionId: region }),
        madeToOrder: await search({ availability: "made_to_order" }),
        words: await search({ words: ["cantaro", "vidriado"] }),
        description: await search({ words: ["alpaca"] }),
        literalPercent: await search({ words: ["100%_"] }),
        wildcardDoesNotMatchAll: await search({ words: ["%"] }),
        paged: await search({ limit: 1, offset: 1 }),
        detail: (await repo.findPublished(a.id))?.content.name,
        draftHidden: await repo.findPublished(draft.id),
        ids: { a: a.id, b: b.id, juan: ofJuan.id },
      };
    });
    expect(r.all).toEqual(["Manta 100%_pura", "Cántaro de Pucará"]);
    expect(r.bothArtisans).toBe(3);
    expect(r.none).toEqual([]);
    expect(r.byCategory).toEqual(["Manta 100%_pura", "Cántaro de Pucará"]);
    expect(r.byMaterial).toEqual(["Cántaro de Pucará"]);
    expect(r.byOtherMaterial).toEqual(["Manta 100%_pura"]);
    expect(r.byTechnique).toEqual(["Cántaro de Pucará"]);
    expect(r.byRegion).toEqual(["Cántaro de Pucará"]);
    expect(r.madeToOrder).toEqual(["Manta 100%_pura"]);
    expect(r.words).toEqual(["Cántaro de Pucará"]);
    expect(r.description).toEqual(["Manta 100%_pura"]);
    expect(r.literalPercent).toEqual(["Manta 100%_pura"]);
    expect(r.wildcardDoesNotMatchAll).toEqual(["Manta 100%_pura"]);
    expect(r.paged).toEqual(["Cántaro de Pucará"]);
    expect(r.detail).toBe("Cántaro de Pucará");
    expect(r.draftHidden).toBeNull();
  });

  test("las restricciones de la base respaldan al dominio: publicado sin precio es imposible", async () => {
    const code = await inRollback(db, async (tx) => {
      const repo = new DrizzleProductRepository(tx);
      const owner = await profile(tx, "rosa");
      const p = await published(repo, owner);
      // Saltándose el dominio (restore con datos incoherentes), PostgreSQL lo rechaza.
      const broken = Product.restore({ ...p.toProps(), price: null });
      return repo.update(broken).then(
        () => null,
        (e: { cause?: { code?: string } }) => e.cause?.code,
      );
    });
    expect(code).toBe("23514");
  });
});
