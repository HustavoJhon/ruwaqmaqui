// Puertos de catalog. Los implementan infrastructure/ (PostgreSQL y disco) y apps/api, que inyecta la cuenta de
// la sesión, los perfiles de artisan-identity y la taxonomía de craft-taxonomy: el módulo no importa otros módulos.
import type { Availability } from "../domain/rules";
import type { Product } from "../domain/product";

/** Búsqueda y filtros del catálogo público. Todos opcionales; se combinan con Y. */
export interface CatalogQuery {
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

export interface PublishedProductSearch extends Omit<CatalogQuery, "q" | "page"> {
  /** Palabras ya normalizadas (normalizeSearchText); cada una debe aparecer en nombre o descripción. */
  words: string[];
  /** Solo productos de estos artesanos (los publicados). */
  artisanIds: string[];
  limit: number;
  offset: number;
}

export interface ProductRepository {
  /** Un producto del artesano indicado (cualquier estado), o null si no existe o es de otro. */
  findOwned(productId: string, artisanProfileId: string): Promise<Product | null>;
  listOwned(artisanProfileId: string): Promise<Product[]>;
  findPublished(productId: string): Promise<Product | null>;
  searchPublished(search: PublishedProductSearch): Promise<Product[]>;
  insert(product: Product): Promise<void>;
  /** Guarda el producto y su galería (imágenes añadidas, quitadas, reordenadas). */
  update(product: Product): Promise<void>;
}

export interface StoredMedia {
  bytes: Uint8Array;
  contentType: string;
}

/** Archivos de medios por clave. La implementación local guarda en disco; en producción, almacenamiento de objetos. */
export interface MediaStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredMedia | null>;
  delete(key: string): Promise<void>;
}

/** Cuenta autenticada que actúa, resuelta por apps/api a partir de la sesión. */
export interface Account {
  id: string;
  emailVerified: boolean;
}

export interface TermRef {
  id: string;
  name: string;
  locale: string;
}

export interface RegionRef extends TermRef {
  countryCode: string;
}

/** Ficha pública de un artesano, tal como la da artisan-identity. */
export interface ArtisanCard {
  id: string;
  displayName: string;
  workshopName: string | null;
  locale: string;
  craft: TermRef | null;
  region: RegionRef | null;
  locality: string;
}

export interface ArtisanReader {
  /** Perfil de la cuenta (cualquier estado), o null si todavía no tiene. */
  getOwnProfile(account: Account): Promise<{ id: string; status: string } | null>;
  /** Fichas de los artesanos publicados con esos IDs. */
  getPublicCards(profileIds: string[]): Promise<ArtisanCard[]>;
  listPublishedIds(): Promise<string[]>;
}

export interface TaxonomyTerm extends TermRef {
  slug: string;
}

export interface TaxonomyReader {
  listCategories(): Promise<TaxonomyTerm[]>;
  listCrafts(): Promise<TaxonomyTerm[]>;
  listTechniquesByCraft(craftId: string): Promise<(TaxonomyTerm & { craftId: string })[]>;
  listMaterials(): Promise<TaxonomyTerm[]>;
  listRegions(): Promise<(TaxonomyTerm & { countryCode: string })[]>;
}

export interface Clock {
  now(): Date;
}

export class ProductNotFoundError extends Error {
  override name = "ProductNotFoundError";
  constructor() {
    super("Producto no encontrado.");
  }
}

/** Para crear productos hace falta un perfil de artesano (pueden ser borradores aunque no esté publicado). */
export class ArtisanProfileRequiredError extends Error {
  override name = "ArtisanProfileRequiredError";
  constructor() {
    super("Crea tu perfil de artesano antes de añadir productos.");
  }
}
