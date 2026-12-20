// Esquema PostgreSQL del módulo catalog (EPIC-08). Propiedad de modules/catalog: ningún otro módulo lo consulta
// directamente (docs/architecture/04-contratos/catalog.md).
//
// - Un producto pertenece a un perfil de artesano (FK). Si el perfil desaparece, sus productos también. La
//   Tienda del contrato todavía no existe (requiere Verificación Nivel 1, EPIC-05): se añadirá sin romper esto.
// - Estados: draft → published → archived (y vuelta a draft). Solo los publicados son públicos.
// - Precio en la moneda base del vendedor (ADR-0004): importe entero en unidades menores de la moneda (céntimos,
//   o yenes para JPY) y código ISO 4217. Nunca float. La moneda de pago se decide en el checkout (commerce), no
//   aquí: este precio es el que fija el artesano (P5).
// - Disponibilidad explícita (ADR-0003): `ready_to_ship` con stock, o `made_to_order` con plazo de producción en
//   días. Los CHECK impiden mezclar los dos modos.
// - Clasificación por ID estable de craft-taxonomy, sin FK entre módulos (igual que artisan-identity).
// - `search_text`: nombre y descripción normalizados (minúsculas, sin tildes) para buscar sin extensiones.
import { sql } from "drizzle-orm";
import {
  bigint,
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { artisanProfiles } from "./artisan-identity";

export const PRODUCT_STATUSES = ["draft", "published", "archived"] as const;
export const PRODUCT_AVAILABILITIES = ["ready_to_ship", "made_to_order"] as const;
export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey(),
    artisanProfileId: uuid("artisan_profile_id")
      .notNull()
      .references(() => artisanProfiles.id, { onDelete: "cascade" }),
    status: text("status", { enum: PRODUCT_STATUSES }).notNull().default("draft"),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    story: text("story").notNull().default(""),
    locale: text("locale").notNull(),
    categoryId: uuid("category_id"),
    craftId: uuid("craft_id"),
    techniqueIds: uuid("technique_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    materialIds: uuid("material_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    regionId: uuid("region_id"),
    locality: text("locality").notNull().default(""),
    community: text("community").notNull().default(""),
    priceAmount: bigint("price_amount", { mode: "number" }),
    priceCurrency: char("price_currency", { length: 3 }),
    availability: text("availability", { enum: PRODUCT_AVAILABILITIES })
      .notNull()
      .default("ready_to_ship"),
    stock: integer("stock"),
    leadTimeMinDays: integer("lead_time_min_days"),
    leadTimeMaxDays: integer("lead_time_max_days"),
    searchText: text("search_text").notNull().default(""),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("products_status_check", sql`${t.status} in ('draft','published','archived')`),
    check(
      "products_availability_check",
      sql`${t.availability} in ('ready_to_ship','made_to_order')`,
    ),
    check(
      "products_price_check",
      // Explícito con "is not null": un CHECK que evalúa a NULL se considera cumplido.
      sql`(${t.priceAmount} is null and ${t.priceCurrency} is null) or (${t.priceAmount} is not null and ${t.priceCurrency} is not null and ${t.priceAmount} > 0 and ${t.priceCurrency} ~ '^[A-Z]{3}$')`,
    ),
    check("products_stock_check", sql`${t.stock} is null or ${t.stock} >= 0`),
    check(
      "products_lead_time_check",
      sql`(${t.leadTimeMinDays} is null or ${t.leadTimeMinDays} between 1 and 365) and (${t.leadTimeMaxDays} is null or ${t.leadTimeMaxDays} between 1 and 365) and (${t.leadTimeMinDays} is null or ${t.leadTimeMaxDays} is null or ${t.leadTimeMaxDays} >= ${t.leadTimeMinDays})`,
    ),
    check(
      "products_availability_mode_check",
      sql`(${t.availability} = 'ready_to_ship' and ${t.leadTimeMinDays} is null and ${t.leadTimeMaxDays} is null) or (${t.availability} = 'made_to_order' and ${t.stock} is null)`,
    ),
    check(
      "products_published_check",
      sql`${t.status} <> 'published' or (${t.publishedAt} is not null and ${t.priceAmount} is not null and ${t.categoryId} is not null and (${t.availability} = 'made_to_order' or ${t.stock} is not null))`,
    ),
    check("products_archived_check", sql`${t.status} <> 'archived' or ${t.archivedAt} is not null`),
    index("products_status_published_at_idx").on(t.status, t.publishedAt),
    index("products_artisan_profile_id_idx").on(t.artisanProfileId),
    index("products_material_ids_idx").using("gin", t.materialIds),
    index("products_technique_ids_idx").using("gin", t.techniqueIds),
  ],
);

/** Galería del producto: la primera imagen (posición más baja) es la principal. */
export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Clave del archivo en el almacenamiento de medios (nunca una ruta del sistema de archivos). */
    storageKey: text("storage_key").notNull().unique(),
    contentType: text("content_type", { enum: PRODUCT_IMAGE_TYPES }).notNull(),
    byteSize: integer("byte_size").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    altText: text("alt_text").notNull().default(""),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "product_images_content_type_check",
      sql`${t.contentType} in ('image/jpeg','image/png','image/webp')`,
    ),
    check(
      "product_images_size_check",
      sql`${t.byteSize} > 0 and ${t.width} > 0 and ${t.height} > 0 and ${t.position} >= 0`,
    ),
    index("product_images_product_id_position_idx").on(t.productId, t.position),
  ],
);
