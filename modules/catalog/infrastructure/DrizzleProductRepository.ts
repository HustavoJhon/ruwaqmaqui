// Repositorio PostgreSQL de productos y su galería. Sin JOIN contra tablas de otros módulos: la lista de
// artesanos publicados llega como parámetro desde artisan-identity.
import { productImages, products } from "@ruwaqmaqui/db/schema/catalog";
import {
  and,
  arrayContains,
  asc,
  desc,
  eq,
  inArray,
  isNull,
  notInArray,
  sql,
  type SQL,
} from "drizzle-orm";
import type { ProductRepository, PublishedProductSearch } from "../application/ports";
import { Product, type ProductImage } from "../domain/product";
import { isCurrency } from "../domain/rules";
import type { Database } from "./database";

type Row = typeof products.$inferSelect;
type ImageRow = typeof productImages.$inferSelect;

function toProduct(row: Row, images: ImageRow[]): Product {
  const currency = row.priceCurrency;
  return Product.restore({
    id: row.id,
    artisanProfileId: row.artisanProfileId,
    status: row.status,
    name: row.name,
    description: row.description,
    story: row.story,
    locale: row.locale,
    categoryId: row.categoryId,
    craftId: row.craftId,
    techniqueIds: row.techniqueIds,
    materialIds: row.materialIds,
    regionId: row.regionId,
    locality: row.locality,
    community: row.community,
    price:
      row.priceAmount !== null && currency !== null && isCurrency(currency)
        ? { amount: row.priceAmount, currency }
        : null,
    availability: row.availability,
    stock: row.stock,
    leadTimeMinDays: row.leadTimeMinDays,
    leadTimeMaxDays: row.leadTimeMaxDays,
    images: images.map(
      (i): ProductImage => ({
        id: i.id,
        storageKey: i.storageKey,
        contentType: i.contentType,
        byteSize: i.byteSize,
        width: i.width,
        height: i.height,
        altText: i.altText,
        position: i.position,
      }),
    ),
    publishedAt: row.publishedAt,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

function toRow(product: Product) {
  const p = product.toProps();
  return {
    id: p.id,
    artisanProfileId: p.artisanProfileId,
    status: p.status,
    name: p.name,
    description: p.description,
    story: p.story,
    locale: p.locale,
    categoryId: p.categoryId,
    craftId: p.craftId,
    techniqueIds: p.techniqueIds,
    materialIds: p.materialIds,
    regionId: p.regionId,
    locality: p.locality,
    community: p.community,
    priceAmount: p.price?.amount ?? null,
    priceCurrency: p.price?.currency ?? null,
    availability: p.availability,
    stock: p.stock,
    leadTimeMinDays: p.leadTimeMinDays,
    leadTimeMaxDays: p.leadTimeMaxDays,
    searchText: product.searchText,
    publishedAt: p.publishedAt,
    archivedAt: p.archivedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/** Escapa los comodines de LIKE: lo que escribe el visitante siempre es texto literal. */
const likeLiteral = (word: string) => `%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export class DrizzleProductRepository implements ProductRepository {
  constructor(private readonly db: Database) {}

  private async withImages(rows: Row[]): Promise<Product[]> {
    if (rows.length === 0) return [];
    const images = await this.db
      .select()
      .from(productImages)
      .where(
        inArray(
          productImages.productId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(asc(productImages.position));
    const byProduct = Map.groupBy(images, (i) => i.productId);
    return rows.map((r) => toProduct(r, byProduct.get(r.id) ?? []));
  }

  private async one(where: SQL | undefined): Promise<Product | null> {
    const rows = await this.db
      .select()
      .from(products)
      .where(and(where, isNull(products.deletedAt)));
    return (await this.withImages(rows))[0] ?? null;
  }

  findOwned(productId: string, artisanProfileId: string) {
    return this.one(
      and(eq(products.id, productId), eq(products.artisanProfileId, artisanProfileId)),
    );
  }

  async listOwned(artisanProfileId: string): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(and(eq(products.artisanProfileId, artisanProfileId), isNull(products.deletedAt)))
      .orderBy(desc(products.updatedAt), desc(products.id));
    return this.withImages(rows);
  }

  findPublished(productId: string) {
    return this.one(and(eq(products.id, productId), eq(products.status, "published")));
  }

  async searchPublished(s: PublishedProductSearch): Promise<Product[]> {
    if (s.artisanIds.length === 0) return [];
    const filters: (SQL | undefined)[] = [
      eq(products.status, "published"),
      isNull(products.deletedAt),
      inArray(products.artisanProfileId, s.artisanIds),
      s.categoryId ? eq(products.categoryId, s.categoryId) : undefined,
      s.craftId ? eq(products.craftId, s.craftId) : undefined,
      s.regionId ? eq(products.regionId, s.regionId) : undefined,
      s.availability ? eq(products.availability, s.availability) : undefined,
      s.materialId ? arrayContains(products.materialIds, [s.materialId]) : undefined,
      s.techniqueId ? arrayContains(products.techniqueIds, [s.techniqueId]) : undefined,
      ...s.words.map((w) => sql`${products.searchText} like ${likeLiteral(w)}`),
    ];
    const rows = await this.db
      .select()
      .from(products)
      .where(and(...filters))
      .orderBy(desc(products.publishedAt), desc(products.id))
      .limit(s.limit)
      .offset(s.offset);
    return this.withImages(rows);
  }

  async insert(product: Product): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(products).values(toRow(product));
      await this.saveImages(tx as unknown as Database, product);
    });
  }

  async update(product: Product): Promise<void> {
    const { id, artisanProfileId, createdAt: _c, ...changes } = toRow(product);
    await this.db.transaction(async (tx) => {
      // El dueño forma parte de la condición: un producto nunca cambia de artesano.
      const updated = await tx
        .update(products)
        .set(changes)
        .where(
          and(
            eq(products.id, id),
            eq(products.artisanProfileId, artisanProfileId),
            isNull(products.deletedAt),
          ),
        )
        .returning({ id: products.id });
      if (updated.length === 0) throw new Error(`Producto ${id} inexistente o de otro artesano.`);
      await this.saveImages(tx as unknown as Database, product);
    });
  }

  /** Deja en la base exactamente la galería del producto: borra las quitadas y guarda el resto. */
  private async saveImages(tx: Database, product: Product) {
    const images = product.images;
    const ids = images.map((i) => i.id);
    await tx
      .delete(productImages)
      .where(
        and(
          eq(productImages.productId, product.id),
          ids.length > 0 ? notInArray(productImages.id, ids) : undefined,
        ),
      );
    for (const i of images) {
      await tx
        .insert(productImages)
        .values({ ...i, productId: product.id })
        .onConflictDoUpdate({
          target: productImages.id,
          set: { altText: i.altText, position: i.position },
          // Nunca reasigna una imagen de otro producto.
          setWhere: eq(productImages.productId, product.id),
        });
    }
  }
}
