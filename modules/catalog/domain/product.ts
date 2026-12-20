// Dominio de catalog (EPIC-08): el Producto que ofrece un artesano, con su galería.
//
// Invariantes:
// - Pertenece a un perfil de artesano y nunca cambia de dueño. ID UUIDv7.
// - Estados: draft → published → archived; archivar o retirar vuelve a dejarlo fuera de la vista pública, y
//   un archivado vuelve a borrador para editarse y publicarse de nuevo.
// - Publicar exige la ficha completa (PUBLICATION_REQUIREMENTS), al menos una foto y el perfil del artesano
//   publicado. Un producto publicado no puede quedar incompleto al editarlo.
// - Precio en unidades menores de una moneda ISO 4217 admitida (moneda del vendedor, ADR-0004).
// - Disponibilidad explícita (ADR-0003): en stock con unidades, o bajo pedido con plazo de producción en días.
// Los errores llevan códigos por campo: cada interfaz los presenta en su idioma.
import { generateId, UUID_V7_PATTERN } from "@ruwaqmaqui/core";
import type { ImageInfo } from "./image-probe";
import {
  AVAILABILITIES,
  isCurrency,
  normalizeSearchText,
  PRODUCT_LIMITS as L,
  PRODUCT_STATUSES,
  type ProductContent,
  type ProductIssue,
  type ProductStatus,
  type PublicationRequirement,
} from "./rules";

export * from "./rules";

export interface ProductImage {
  id: string;
  storageKey: string;
  contentType: ImageInfo["contentType"];
  byteSize: number;
  width: number;
  height: number;
  altText: string;
  /** Orden en la galería: la primera es la principal. */
  position: number;
}

export interface ProductProps extends ProductContent {
  id: string;
  artisanProfileId: string;
  status: ProductStatus;
  images: ProductImage[];
  publishedAt: Date | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class InvalidProductError extends Error {
  override name = "InvalidProductError";
  constructor(readonly issues: ProductIssue[]) {
    super(`Producto inválido: ${issues.map((i) => `${i.field}:${i.code}`).join(", ")}`);
  }
}

export type ProductStateCode = "incomplete" | "not_published" | "already_archived" | "not_archived";

export class ProductStateError extends Error {
  override name = "ProductStateError";
  constructor(
    readonly code: ProductStateCode,
    readonly missing: PublicationRequirement[] = [],
  ) {
    super(code === "incomplete" ? `Producto incompleto: ${missing.join(", ")}` : `Estado: ${code}`);
  }
}

const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
const multiLine = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
const length = (value: string) => [...value].length;
const isInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

/** Normaliza y valida el contenido. Lanza InvalidProductError con todos los problemas. */
export function normalizeProductContent(input: ProductContent): ProductContent {
  const issues: ProductIssue[] = [];
  const text = (field: ProductIssue["field"], value: string, max: number, multi = false) => {
    const v = multi ? multiLine(value) : oneLine(value);
    if (length(v) > max) issues.push({ field, code: "too_long", limit: max });
    return v;
  };

  const name = oneLine(input.name);
  if (!name) issues.push({ field: "name", code: "required" });
  else if (length(name) < L.nameMin)
    issues.push({ field: "name", code: "too_short", limit: L.nameMin });
  else if (length(name) > L.nameMax)
    issues.push({ field: "name", code: "too_long", limit: L.nameMax });

  const description = text("description", input.description, L.descriptionMax, true);
  const story = text("story", input.story, L.storyMax, true);
  if (!LOCALE_PATTERN.test(input.locale)) issues.push({ field: "locale", code: "invalid" });

  const id = (field: ProductIssue["field"], value: string | null) => {
    if (value === null || value === "") return null;
    if (!UUID_V7_PATTERN.test(value)) {
      issues.push({ field, code: "invalid" });
      return null;
    }
    return value;
  };
  const ids = (field: ProductIssue["field"], values: string[], max: number) => {
    const unique = [...new Set(values)];
    if (unique.some((v) => !UUID_V7_PATTERN.test(v))) issues.push({ field, code: "invalid" });
    else if (unique.length > max) issues.push({ field, code: "too_many", limit: max });
    return unique;
  };
  const categoryId = id("categoryId", input.categoryId);
  const craftId = id("craftId", input.craftId);
  const techniqueIds = ids("techniqueIds", input.techniqueIds, L.techniquesMax);
  const materialIds = ids("materialIds", input.materialIds, L.materialsMax);
  const regionId = id("regionId", input.regionId);
  const locality = text("locality", input.locality, L.localityMax);
  const community = text("community", input.community, L.communityMax);

  let price = input.price;
  if (price !== null) {
    if (!isCurrency(price.currency)) {
      issues.push({ field: "price", code: "unsupported_currency" });
      price = null;
    } else if (!isInt(price.amount) || price.amount <= 0) {
      issues.push({ field: "price", code: "invalid" });
    } else if (price.amount > L.priceMinorMax) {
      issues.push({ field: "price", code: "too_large", limit: L.priceMinorMax });
    }
  }

  const availability = input.availability;
  if (!AVAILABILITIES.includes(availability))
    issues.push({ field: "availability", code: "invalid" });
  let stock = input.stock;
  let leadTimeMinDays = input.leadTimeMinDays;
  let leadTimeMaxDays = input.leadTimeMaxDays;
  if (availability === "ready_to_ship") {
    // Los datos del otro modo se descartan: cambiar de modo no debe obligar a vaciar campos ocultos.
    leadTimeMinDays = null;
    leadTimeMaxDays = null;
    if (stock !== null && (!isInt(stock) || stock < 0))
      issues.push({ field: "stock", code: "invalid" });
    else if (stock !== null && stock > L.stockMax)
      issues.push({ field: "stock", code: "too_large", limit: L.stockMax });
  } else {
    stock = null;
    const day = (v: number | null) =>
      v === null || (isInt(v) && v >= L.leadTimeMinDays && v <= L.leadTimeMaxDays);
    if (!day(leadTimeMinDays) || !day(leadTimeMaxDays))
      issues.push({ field: "leadTime", code: "invalid", limit: L.leadTimeMaxDays });
    else if (
      leadTimeMinDays !== null &&
      leadTimeMaxDays !== null &&
      leadTimeMaxDays < leadTimeMinDays
    )
      issues.push({ field: "leadTime", code: "invalid" });
    // Con un solo extremo, el plazo es exacto.
    else if (leadTimeMinDays === null && leadTimeMaxDays !== null)
      leadTimeMinDays = leadTimeMaxDays;
    else if (leadTimeMaxDays === null && leadTimeMinDays !== null)
      leadTimeMaxDays = leadTimeMinDays;
  }

  if (issues.length > 0) throw new InvalidProductError(issues);
  return {
    name,
    description,
    story,
    locale: input.locale,
    categoryId,
    craftId,
    techniqueIds,
    materialIds,
    regionId,
    locality,
    community,
    price: price && { amount: price.amount, currency: price.currency },
    availability,
    stock,
    leadTimeMinDays,
    leadTimeMaxDays,
  };
}

/** Lo que le falta a la ficha para publicarse (sin contar el perfil del artesano). */
export function missingForPublication(
  content: ProductContent,
  imageCount: number,
  status: ProductStatus = "draft",
): PublicationRequirement[] {
  const missing: PublicationRequirement[] = [];
  if (!content.name) missing.push("name");
  if (length(content.description) < L.descriptionMin) missing.push("description");
  if (!content.categoryId) missing.push("categoryId");
  if (!content.price) missing.push("price");
  if (content.availability === "ready_to_ship") {
    // Para publicar hace falta al menos una unidad; ya publicado, puede quedarse en 0 (agotado).
    if (content.stock === null || (status !== "published" && content.stock < 1))
      missing.push("stock");
  } else if (content.leadTimeMinDays === null || content.leadTimeMaxDays === null) {
    missing.push("leadTime");
  }
  if (imageCount === 0) missing.push("images");
  return missing;
}

/** Texto en el que se busca: nombre y descripción normalizados. */
export const searchTextOf = (content: Pick<ProductContent, "name" | "description">) =>
  normalizeSearchText(`${content.name} ${content.description}`);

export class Product {
  private constructor(private readonly props: Readonly<ProductProps>) {
    Object.freeze(this);
  }

  static create(input: { artisanProfileId: string; content: ProductContent; now: Date }): Product {
    if (!UUID_V7_PATTERN.test(input.artisanProfileId))
      throw new Error("Un producto siempre pertenece a un perfil de artesano.");
    return new Product({
      ...normalizeProductContent(input.content),
      id: generateId(),
      artisanProfileId: input.artisanProfileId,
      status: "draft",
      images: [],
      publishedAt: null,
      archivedAt: null,
      createdAt: input.now,
      updatedAt: input.now,
    });
  }

  static restore(props: ProductProps): Product {
    if (!UUID_V7_PATTERN.test(props.id)) throw new Error("El id del producto debe ser un UUIDv7.");
    if (!PRODUCT_STATUSES.includes(props.status))
      throw new Error("Estado de producto desconocido.");
    const images = [...props.images].sort((a, b) => a.position - b.position);
    return new Product({ ...props, ...normalizeProductContent(props), images });
  }

  get id() {
    return this.props.id;
  }
  get artisanProfileId() {
    return this.props.artisanProfileId;
  }
  get status() {
    return this.props.status;
  }
  get content(): ProductContent {
    const p = this.props;
    return {
      name: p.name,
      description: p.description,
      story: p.story,
      locale: p.locale,
      categoryId: p.categoryId,
      craftId: p.craftId,
      techniqueIds: [...p.techniqueIds],
      materialIds: [...p.materialIds],
      regionId: p.regionId,
      locality: p.locality,
      community: p.community,
      price: p.price && { ...p.price },
      availability: p.availability,
      stock: p.stock,
      leadTimeMinDays: p.leadTimeMinDays,
      leadTimeMaxDays: p.leadTimeMaxDays,
    };
  }
  get images(): ProductImage[] {
    return this.props.images.map((i) => ({ ...i }));
  }
  get missingForPublication(): PublicationRequirement[] {
    return missingForPublication(this.props, this.props.images.length, this.props.status);
  }

  private with(changes: Partial<ProductProps>, now: Date): Product {
    return new Product({ ...this.props, ...changes, updatedAt: now });
  }

  private assertStillComplete(next: Product): Product {
    if (next.status === "published") {
      const missing = next.missingForPublication;
      if (missing.length > 0) throw new ProductStateError("incomplete", missing);
    }
    return next;
  }

  withContent(content: ProductContent, now: Date): Product {
    return this.assertStillComplete(this.with(normalizeProductContent(content), now));
  }

  addImage(image: Omit<ProductImage, "position">, now: Date): Product {
    if (this.props.images.length >= L.imagesMax)
      throw new InvalidProductError([{ field: "images", code: "too_many", limit: L.imagesMax }]);
    const position = Math.max(-1, ...this.props.images.map((i) => i.position)) + 1;
    const altText = oneLine(image.altText);
    if (length(altText) > L.altTextMax)
      throw new InvalidProductError([{ field: "altText", code: "too_long", limit: L.altTextMax }]);
    return this.with({ images: [...this.props.images, { ...image, altText, position }] }, now);
  }

  hasImage(imageId: string) {
    return this.props.images.some((i) => i.id === imageId);
  }

  removeImage(imageId: string, now: Date): Product {
    const images = this.props.images
      .filter((i) => i.id !== imageId)
      .map((i, position) => ({ ...i, position }));
    return this.assertStillComplete(this.with({ images }, now));
  }

  updateImageAlt(imageId: string, altText: string, now: Date): Product {
    const text = oneLine(altText);
    if (length(text) > L.altTextMax)
      throw new InvalidProductError([{ field: "altText", code: "too_long", limit: L.altTextMax }]);
    return this.with(
      { images: this.props.images.map((i) => (i.id === imageId ? { ...i, altText: text } : i)) },
      now,
    );
  }

  /** Nuevo orden de la galería: exactamente las mismas imágenes. */
  reorderImages(imageIds: string[], now: Date): Product {
    const current = new Map(this.props.images.map((i) => [i.id, i]));
    if (imageIds.length !== current.size || new Set(imageIds).size !== imageIds.length)
      throw new InvalidProductError([{ field: "images", code: "invalid" }]);
    const images = imageIds.map((id, position) => {
      const image = current.get(id);
      if (!image) throw new InvalidProductError([{ field: "images", code: "invalid" }]);
      return { ...image, position };
    });
    return this.with({ images }, now);
  }

  /**
   * Publica. Exige la ficha completa y el perfil del artesano publicado; repetirla sobre un producto
   * publicado no cambia nada. Un archivado debe volver antes a borrador.
   */
  publish(input: { artisanPublished: boolean; now: Date }): Product {
    if (this.props.status === "published") return this;
    if (this.props.status === "archived") throw new ProductStateError("already_archived");
    const missing = this.missingForPublication;
    if (!input.artisanPublished) missing.push("artisanProfile");
    if (missing.length > 0) throw new ProductStateError("incomplete", missing);
    return this.with({ status: "published", publishedAt: input.now }, input.now);
  }

  /** Retira de la vista pública un producto publicado: vuelve a borrador. */
  unpublish(now: Date): Product {
    if (this.props.status !== "published") throw new ProductStateError("not_published");
    return this.with({ status: "draft", publishedAt: null }, now);
  }

  archive(now: Date): Product {
    if (this.props.status === "archived") throw new ProductStateError("already_archived");
    return this.with({ status: "archived", archivedAt: now, publishedAt: null }, now);
  }

  /** Recupera un archivado como borrador. */
  restoreFromArchive(now: Date): Product {
    if (this.props.status !== "archived") throw new ProductStateError("not_archived");
    return this.with({ status: "draft", archivedAt: null }, now);
  }

  get searchText() {
    return searchTextOf(this.props);
  }

  toProps(): ProductProps {
    return { ...this.props, ...this.content, images: this.images };
  }
}

/** Plazo de producción mostrado: "7–21" o "10". */
export const leadTimeOf = (c: Pick<ProductContent, "leadTimeMinDays" | "leadTimeMaxDays">) =>
  c.leadTimeMinDays === null
    ? null
    : { minDays: c.leadTimeMinDays, maxDays: c.leadTimeMaxDays ?? c.leadTimeMinDays };
