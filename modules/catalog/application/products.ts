// Commands y queries de catalog.
//
// Permisos: todo Command recibe la cuenta autenticada; el producto se busca siempre junto con el perfil de
// artesano de esa cuenta, así que un producto ajeno es indistinguible de uno inexistente (404). No existe todavía
// ningún rol administrativo (EPIC-06).
//
// Lectura pública: solo productos publicados de artesanos con el perfil publicado. Si un artesano despublica su
// perfil, sus productos desaparecen del catálogo sin tocarlos.
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import { IMAGE_EXTENSIONS, probeImage } from "../domain/image-probe";
import { InvalidProductError, Product } from "../domain/product";
import {
  AVAILABILITIES,
  normalizeSearchText,
  PRODUCT_LIMITS as L,
  type ProductContent,
  type ProductIssue,
} from "../domain/rules";
import {
  type Account,
  ArtisanProfileRequiredError,
  type ArtisanReader,
  type CatalogQuery,
  type Clock,
  type MediaStorage,
  ProductNotFoundError,
  type ProductRepository,
  type TaxonomyReader,
} from "./ports";
import {
  loadTerms,
  type OwnerProductSummary,
  type OwnerProductView,
  type ProductCardView,
  type PublicProductView,
  toCard,
  toDisplay,
  toSummary,
} from "./views";

export interface CatalogDeps {
  repository: ProductRepository;
  storage: MediaStorage;
  artisans: ArtisanReader;
  taxonomy: TaxonomyReader;
  clock: Clock;
  /** Prefijo de las URL públicas de las imágenes (p. ej. /api/catalog/media). */
  mediaBaseUrl: string;
}

export const PAGE_SIZE = 24;
const MAX_PAGE = 100;
const MAX_WORDS = 8;
const MAX_WORD_LENGTH = 50;

export interface CatalogPage {
  products: ProductCardView[];
  page: number;
  hasMore: boolean;
}

/** Comprueba que los términos existen y que las técnicas son del oficio elegido. */
async function assertTermsExist(content: ProductContent, taxonomy: TaxonomyReader) {
  const issues: ProductIssue[] = [];
  const terms = await loadTerms(taxonomy);
  if (content.categoryId && !terms.categories.has(content.categoryId))
    issues.push({ field: "categoryId", code: "unknown_term" });
  const craftKnown = content.craftId !== null && terms.crafts.has(content.craftId);
  if (content.craftId && !craftKnown) issues.push({ field: "craftId", code: "unknown_term" });
  if (content.techniqueIds.length > 0) {
    const allowed = craftKnown
      ? new Set((await taxonomy.listTechniquesByCraft(content.craftId!)).map((t) => t.id))
      : new Set<string>();
    if (content.techniqueIds.some((id) => !allowed.has(id)))
      issues.push({ field: "techniqueIds", code: "not_in_craft" });
  }
  if (content.materialIds.some((id) => !terms.materials.has(id)))
    issues.push({ field: "materialIds", code: "unknown_term" });
  if (content.regionId && !terms.regions.has(content.regionId))
    issues.push({ field: "regionId", code: "unknown_term" });
  if (issues.length > 0) throw new InvalidProductError(issues);
}

/** Palabras de búsqueda normalizadas; los comodines de LIKE se tratan como texto en el repositorio. */
export function searchWords(q: string | undefined): string[] {
  if (!q) return [];
  return [...new Set(normalizeSearchText(q).split(" "))]
    .filter(Boolean)
    .map((w) => w.slice(0, MAX_WORD_LENGTH))
    .slice(0, MAX_WORDS);
}

export function makeCatalog(deps: CatalogDeps) {
  const media = { taxonomy: deps.taxonomy, mediaBaseUrl: deps.mediaBaseUrl };

  async function ownerContext(account: Account) {
    const profile = await deps.artisans.getOwnProfile(account);
    if (!profile) throw new ArtisanProfileRequiredError();
    return profile;
  }

  async function owned(account: Account, productId: string) {
    const profile = await ownerContext(account);
    if (!UUID_V7_PATTERN.test(productId)) throw new ProductNotFoundError();
    const product = await deps.repository.findOwned(productId, profile.id);
    if (!product) throw new ProductNotFoundError();
    return { product, profile };
  }

  async function view(product: Product, artisanStatus: string): Promise<OwnerProductView> {
    const p = product.toProps();
    return {
      id: p.id,
      status: p.status,
      content: product.content,
      display: await toDisplay(product, media),
      missingForPublication: product.missingForPublication,
      artisanPublished: artisanStatus === "published",
      publishedAt: p.publishedAt?.toISOString() ?? null,
      archivedAt: p.archivedAt?.toISOString() ?? null,
      updatedAt: p.updatedAt.toISOString(),
    };
  }

  async function save(product: Product, artisanStatus: string) {
    await deps.repository.update(product);
    return view(product, artisanStatus);
  }

  return {
    async listOwnProducts(account: Account): Promise<OwnerProductSummary[]> {
      const profile = await ownerContext(account);
      const products = await deps.repository.listOwned(profile.id);
      return products.map((p) => toSummary(p, deps.mediaBaseUrl));
    },

    async getOwnProduct(account: Account, productId: string): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      return view(product, profile.status);
    },

    /** Siempre como borrador, asociado al perfil de la cuenta. */
    async createProduct(account: Account, input: ProductContent): Promise<OwnerProductView> {
      const profile = await ownerContext(account);
      const product = Product.create({
        artisanProfileId: profile.id,
        content: input,
        now: deps.clock.now(),
      });
      await assertTermsExist(product.content, deps.taxonomy);
      await deps.repository.insert(product);
      return view(product, profile.status);
    },

    async updateProduct(
      account: Account,
      productId: string,
      input: ProductContent,
    ): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      const next = product.withContent(input, deps.clock.now());
      await assertTermsExist(next.content, deps.taxonomy);
      return save(next, profile.status);
    },

    /**
     * Añade una foto. El tipo y las dimensiones salen del propio archivo; se guarda primero el archivo y, si
     * falla el registro en la base, se borra para no dejar huérfanos.
     */
    async addImage(
      account: Account,
      productId: string,
      bytes: Uint8Array,
      altText: string,
    ): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      if (bytes.byteLength > L.imageBytesMax)
        throw new InvalidProductError([
          { field: "images", code: "too_large", limit: L.imageBytesMax },
        ]);
      const info = probeImage(bytes);
      if (!info) throw new InvalidProductError([{ field: "images", code: "invalid" }]);
      if (Math.min(info.width, info.height) < L.imageSideMin)
        throw new InvalidProductError([
          { field: "images", code: "too_small", limit: L.imageSideMin },
        ]);
      if (Math.max(info.width, info.height) > L.imageSideMax)
        throw new InvalidProductError([
          { field: "images", code: "too_large", limit: L.imageSideMax },
        ]);

      const imageId = generateId();
      const storageKey = `products/${product.id}/${imageId}.${IMAGE_EXTENSIONS[info.contentType]}`;
      const now = deps.clock.now();
      const next = product.addImage(
        { id: imageId, storageKey, byteSize: bytes.byteLength, altText, ...info },
        now,
      );
      await deps.storage.put(storageKey, bytes, info.contentType);
      try {
        return await save(next, profile.status);
      } catch (error) {
        await deps.storage.delete(storageKey).catch(() => {});
        throw error;
      }
    },

    async updateImage(
      account: Account,
      productId: string,
      imageId: string,
      altText: string,
    ): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      if (!product.hasImage(imageId)) throw new ProductNotFoundError();
      return save(product.updateImageAlt(imageId, altText, deps.clock.now()), profile.status);
    },

    async reorderImages(
      account: Account,
      productId: string,
      imageIds: string[],
    ): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      return save(product.reorderImages(imageIds, deps.clock.now()), profile.status);
    },

    async removeImage(
      account: Account,
      productId: string,
      imageId: string,
    ): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      const image = product.images.find((i) => i.id === imageId);
      if (!image) throw new ProductNotFoundError();
      const result = await save(product.removeImage(imageId, deps.clock.now()), profile.status);
      // Después de confirmar en la base: un fallo aquí deja un archivo sin referencia, nunca una referencia rota.
      await deps.storage.delete(image.storageKey).catch(() => {});
      return result;
    },

    async publishProduct(account: Account, productId: string): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      const next = product.publish({
        artisanPublished: profile.status === "published",
        now: deps.clock.now(),
      });
      if (next === product) return view(product, profile.status);
      return save(next, profile.status);
    },

    async unpublishProduct(account: Account, productId: string): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      return save(product.unpublish(deps.clock.now()), profile.status);
    },

    async archiveProduct(account: Account, productId: string): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      return save(product.archive(deps.clock.now()), profile.status);
    },

    async restoreProduct(account: Account, productId: string): Promise<OwnerProductView> {
      const { product, profile } = await owned(account, productId);
      return save(product.restoreFromArchive(deps.clock.now()), profile.status);
    },

    /** Detalle público: producto publicado de un artesano publicado; cualquier otro caso, null. */
    async getPublicProduct(productId: string): Promise<PublicProductView | null> {
      if (!UUID_V7_PATTERN.test(productId)) return null;
      const product = await deps.repository.findPublished(productId);
      if (!product) return null;
      const [artisan] = await deps.artisans.getPublicCards([product.artisanProfileId]);
      if (!artisan) return null;
      return {
        id: product.id,
        ...(await toDisplay(product, media)),
        artisan,
        publishedAt: product.toProps().publishedAt?.toISOString() ?? "",
      };
    },

    /** Catálogo público con búsqueda, filtros y páginas. Un filtro con un ID mal formado no coincide con nada. */
    async searchCatalog(query: CatalogQuery = {}): Promise<CatalogPage> {
      const page = Math.min(Math.max(1, Math.trunc(query.page ?? 1) || 1), MAX_PAGE);
      const empty = { products: [], page, hasMore: false };
      const ids = [
        query.categoryId,
        query.craftId,
        query.materialId,
        query.techniqueId,
        query.regionId,
        query.artisanId,
      ].filter((v): v is string => v !== undefined);
      if (ids.some((id) => !UUID_V7_PATTERN.test(id))) return empty;
      if (query.availability !== undefined && !AVAILABILITIES.includes(query.availability))
        return empty;

      let artisanIds = await deps.artisans.listPublishedIds();
      if (query.artisanId) artisanIds = artisanIds.filter((id) => id === query.artisanId);
      if (artisanIds.length === 0) return empty;

      const rows = await deps.repository.searchPublished({
        ...query,
        words: searchWords(query.q),
        artisanIds,
        limit: PAGE_SIZE + 1,
        offset: (page - 1) * PAGE_SIZE,
      });
      const pageRows = rows.slice(0, PAGE_SIZE);
      if (pageRows.length === 0) return empty;
      const [terms, artisans] = await Promise.all([
        loadTerms(deps.taxonomy),
        deps.artisans.getPublicCards(pageRows.map((p) => p.artisanProfileId)),
      ]);
      const byId = new Map(artisans.map((a) => [a.id, a]));
      const products = pageRows.flatMap((p) => {
        const artisan = byId.get(p.artisanProfileId);
        return artisan ? [toCard(p, artisan, terms, deps.mediaBaseUrl)] : [];
      });
      return { products, page, hasMore: rows.length > PAGE_SIZE };
    },

    /** Archivo de una imagen para servirlo. La clave se valida antes de llegar al almacenamiento. */
    getMedia: (key: string) =>
      MEDIA_KEY.test(key) ? deps.storage.get(key) : Promise.resolve(null),
  };
}

/** products/<productId>/<imageId>.<ext>: sin barras extra, puntos ni rutas relativas. */
export const MEDIA_KEY =
  /^products\/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export type Catalog = ReturnType<typeof makeCatalog>;
