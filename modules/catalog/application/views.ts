// Vistas del catálogo. Los términos de la taxonomía se resuelven a nombre e idioma; un término retirado deja de
// mostrarse sin romper el producto. Las imágenes se exponen por URL pública, nunca por clave de almacenamiento.
import { leadTimeOf, type Product, type ProductImage } from "../domain/product";
import type {
  Availability,
  Money,
  ProductContent,
  ProductStatus,
  PublicationRequirement,
} from "../domain/rules";
import type { ArtisanCard, RegionRef, TaxonomyReader, TermRef } from "./ports";

export interface ImageView {
  id: string;
  url: string;
  width: number;
  height: number;
  altText: string;
}

export interface LeadTime {
  minDays: number;
  maxDays: number;
}

export interface ProductDisplay {
  name: string;
  description: string;
  story: string;
  locale: string;
  category: TermRef | null;
  craft: TermRef | null;
  techniques: TermRef[];
  materials: TermRef[];
  region: RegionRef | null;
  locality: string;
  community: string;
  /** Precio en la moneda base del artesano. La moneda de pago se decide al comprar. */
  price: Money | null;
  availability: Availability;
  stock: number | null;
  leadTime: LeadTime | null;
  images: ImageView[];
}

export type ArtisanRef = ArtisanCard;

export interface PublicProductView extends ProductDisplay {
  id: string;
  artisan: ArtisanRef;
  publishedAt: string;
}

export interface ProductCardView {
  id: string;
  name: string;
  locale: string;
  category: TermRef | null;
  craft: TermRef | null;
  region: RegionRef | null;
  locality: string;
  price: Money | null;
  availability: Availability;
  inStock: boolean;
  leadTime: LeadTime | null;
  image: ImageView | null;
  artisan: Pick<ArtisanCard, "id" | "displayName" | "workshopName" | "locale">;
}

export interface OwnerProductView {
  id: string;
  status: ProductStatus;
  content: ProductContent;
  display: ProductDisplay;
  missingForPublication: PublicationRequirement[];
  /** El perfil del artesano debe estar publicado para publicar productos. */
  artisanPublished: boolean;
  publishedAt: string | null;
  archivedAt: string | null;
  updatedAt: string;
}

export interface OwnerProductSummary {
  id: string;
  status: ProductStatus;
  name: string;
  price: Money | null;
  availability: Availability;
  stock: number | null;
  image: ImageView | null;
  missingCount: number;
  updatedAt: string;
}

const ref = (t: TermRef): TermRef => ({ id: t.id, name: t.name, locale: t.locale });

export async function loadTerms(taxonomy: TaxonomyReader) {
  const [categories, crafts, materials, regions] = await Promise.all([
    taxonomy.listCategories(),
    taxonomy.listCrafts(),
    taxonomy.listMaterials(),
    taxonomy.listRegions(),
  ]);
  return {
    categories: new Map(categories.map((t) => [t.id, t])),
    crafts: new Map(crafts.map((t) => [t.id, t])),
    materials: new Map(materials.map((t) => [t.id, t])),
    regions: new Map(regions.map((t) => [t.id, t])),
  };
}
export type Terms = Awaited<ReturnType<typeof loadTerms>>;

export function imageView(image: ProductImage, mediaBaseUrl: string): ImageView {
  return {
    id: image.id,
    url: `${mediaBaseUrl}/${image.storageKey}`,
    width: image.width,
    height: image.height,
    altText: image.altText,
  };
}

const regionOf = (terms: Terms, id: string | null): RegionRef | null => {
  const r = id ? terms.regions.get(id) : undefined;
  return r ? { ...ref(r), countryCode: r.countryCode } : null;
};
const termOf = (map: Map<string, TermRef>, id: string | null) => {
  const t = id ? map.get(id) : undefined;
  return t ? ref(t) : null;
};

export async function toDisplay(
  product: Product,
  deps: { taxonomy: TaxonomyReader; mediaBaseUrl: string },
  terms?: Terms,
): Promise<ProductDisplay> {
  const t = terms ?? (await loadTerms(deps.taxonomy));
  const c = product.content;
  const craft = termOf(t.crafts, c.craftId);
  const techniques = craft ? await deps.taxonomy.listTechniquesByCraft(craft.id) : [];
  const byId = new Map(techniques.map((x) => [x.id, x]));
  return {
    name: c.name,
    description: c.description,
    story: c.story,
    locale: c.locale,
    category: termOf(t.categories, c.categoryId),
    craft,
    techniques: c.techniqueIds.flatMap((id) => (byId.has(id) ? [ref(byId.get(id)!)] : [])),
    materials: c.materialIds.flatMap((id) =>
      t.materials.has(id) ? [ref(t.materials.get(id)!)] : [],
    ),
    region: regionOf(t, c.regionId),
    locality: c.locality,
    community: c.community,
    price: c.price,
    availability: c.availability,
    stock: c.stock,
    leadTime: leadTimeOf(c),
    images: product.images.map((i) => imageView(i, deps.mediaBaseUrl)),
  };
}

export function toCard(
  product: Product,
  artisan: ArtisanCard,
  terms: Terms,
  mediaBaseUrl: string,
): ProductCardView {
  const c = product.content;
  const first = product.images[0];
  return {
    id: product.id,
    name: c.name,
    locale: c.locale,
    category: termOf(terms.categories, c.categoryId),
    craft: termOf(terms.crafts, c.craftId),
    region: regionOf(terms, c.regionId),
    locality: c.locality,
    price: c.price,
    availability: c.availability,
    inStock: c.availability === "made_to_order" || (c.stock ?? 0) > 0,
    leadTime: leadTimeOf(c),
    image: first ? imageView(first, mediaBaseUrl) : null,
    artisan: {
      id: artisan.id,
      displayName: artisan.displayName,
      workshopName: artisan.workshopName,
      locale: artisan.locale,
    },
  };
}

export function toSummary(product: Product, mediaBaseUrl: string): OwnerProductSummary {
  const p = product.toProps();
  const first = product.images[0];
  return {
    id: p.id,
    status: p.status,
    name: p.name,
    price: p.price,
    availability: p.availability,
    stock: p.stock,
    image: first ? imageView(first, mediaBaseUrl) : null,
    missingCount: product.missingForPublication.length,
    updatedAt: p.updatedAt.toISOString(),
  };
}
