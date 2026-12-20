// Dobles de prueba de la capa de aplicación: repositorio y almacenamiento en memoria, artesanos y taxonomía
// fijos. Solo para pruebas.
import { generateId } from "@ruwaqmaqui/core";
import type { Product } from "../domain/product";
import type { ProductContent } from "../domain/rules";
import type {
  Account,
  ArtisanCard,
  ArtisanReader,
  MediaStorage,
  ProductRepository,
  PublishedProductSearch,
  StoredMedia,
  TaxonomyReader,
} from "./ports";

export class InMemoryProductRepository implements ProductRepository {
  readonly rows = new Map<string, Product>();
  async findOwned(productId: string, artisanProfileId: string) {
    const p = this.rows.get(productId);
    return p && p.artisanProfileId === artisanProfileId ? p : null;
  }
  async listOwned(artisanProfileId: string) {
    return [...this.rows.values()].filter((p) => p.artisanProfileId === artisanProfileId);
  }
  async findPublished(productId: string) {
    const p = this.rows.get(productId);
    return p && p.status === "published" ? p : null;
  }
  async searchPublished(s: PublishedProductSearch) {
    return [...this.rows.values()]
      .filter((p) => p.status === "published" && s.artisanIds.includes(p.artisanProfileId))
      .filter((p) => {
        const c = p.content;
        return (
          (!s.categoryId || c.categoryId === s.categoryId) &&
          (!s.craftId || c.craftId === s.craftId) &&
          (!s.regionId || c.regionId === s.regionId) &&
          (!s.availability || c.availability === s.availability) &&
          (!s.materialId || c.materialIds.includes(s.materialId)) &&
          (!s.techniqueId || c.techniqueIds.includes(s.techniqueId)) &&
          s.words.every((w) => p.searchText.includes(w))
        );
      })
      .sort((a, b) => Number(b.toProps().publishedAt) - Number(a.toProps().publishedAt))
      .slice(s.offset, s.offset + s.limit);
  }
  async insert(product: Product) {
    this.rows.set(product.id, product);
  }
  async update(product: Product) {
    this.rows.set(product.id, product);
  }
}

export class InMemoryMediaStorage implements MediaStorage {
  readonly files = new Map<string, StoredMedia>();
  async put(key: string, bytes: Uint8Array, contentType: string) {
    this.files.set(key, { bytes, contentType });
  }
  async get(key: string) {
    return this.files.get(key) ?? null;
  }
  async delete(key: string) {
    this.files.delete(key);
  }
}

/** Artesanos de prueba: cuenta → perfil, con su estado. */
export class FakeArtisans implements ArtisanReader {
  readonly profiles = new Map<string, ArtisanCard & { accountId: string; status: string }>();
  add(accountId: string, status: "draft" | "published", displayName = "Rosa Quispe") {
    const id = generateId();
    this.profiles.set(id, {
      id,
      accountId,
      status,
      displayName,
      workshopName: null,
      locale: "es",
      craft: null,
      region: null,
      locality: "",
    });
    return id;
  }
  setStatus(profileId: string, status: "draft" | "published") {
    this.profiles.get(profileId)!.status = status;
  }
  async getOwnProfile(account: Account) {
    const p = [...this.profiles.values()].find((x) => x.accountId === account.id);
    return p ? { id: p.id, status: p.status } : null;
  }
  async getPublicCards(ids: string[]) {
    return [...new Set(ids)].flatMap((id) => {
      const p = this.profiles.get(id);
      if (!p || p.status !== "published") return [];
      const { accountId: _a, status: _s, ...card } = p;
      return [card];
    });
  }
  async listPublishedIds() {
    return [...this.profiles.values()].filter((p) => p.status === "published").map((p) => p.id);
  }
}

const term = (name: string, slug: string) => ({ id: generateId(), slug, name, locale: "es" });

export function fakeTaxonomy() {
  const ceramica = term("Cerámica", "ceramica");
  const textileria = term("Textilería", "textileria");
  const torno = { ...term("Torno", "torno"), craftId: ceramica.id };
  const telar = { ...term("Telar de cintura", "telar-de-cintura"), craftId: textileria.id };
  const arcilla = term("Arcilla", "arcilla");
  const alpaca = term("Fibra de alpaca", "fibra-de-alpaca");
  const vajilla = term("Vajilla y cocina", "vajilla-y-cocina");
  const hogar = term("Textiles para el hogar", "textiles-para-el-hogar");
  const puno = { ...term("Puno", "puno"), countryCode: "PE" };
  const cusco = { ...term("Cusco", "cusco"), countryCode: "PE" };
  const terms = {
    ceramica,
    textileria,
    torno,
    telar,
    arcilla,
    alpaca,
    vajilla,
    hogar,
    puno,
    cusco,
  };
  const reader: TaxonomyReader = {
    listCategories: async () => [vajilla, hogar],
    listCrafts: async () => [ceramica, textileria],
    listTechniquesByCraft: async (craftId) => [torno, telar].filter((t) => t.craftId === craftId),
    listMaterials: async () => [arcilla, alpaca],
    listRegions: async () => [puno, cusco],
  };
  return { reader, terms };
}

export const draftContent = (overrides: Partial<ProductContent> = {}): ProductContent => ({
  name: "Cántaro de Pucará",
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
