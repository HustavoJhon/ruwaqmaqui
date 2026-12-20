// Esquema PostgreSQL del módulo craft-taxonomy (EPIC-04, US-04.1.1). Propiedad de modules/craft-taxonomy:
// ningún otro módulo lo consulta directamente, solo a través del contrato público del módulo
// (docs/architecture/04-contratos/craft-taxonomy.md).
//
// - IDs UUIDv7 estables de por vida (T16, contrato): las referencias desde otros módulos van por ID,
//   nunca por texto. Un término no se borra ni se reutiliza: se retira con `deleted_at`.
// - `locale` (BCP 47) guarda el idioma original del texto público (ADR-0004).
// - Una técnica siempre pertenece a un oficio (FK sin cascada: no se puede borrar un oficio con técnicas).
// - Materiales y regiones completan el vocabulario de US-04.1.1. Una región pertenece a un país
//   (ISO 3166-1 alfa-2, ADR-0004) y su slug es único dentro de ese país.
// - Las categorías clasifican productos por su uso o tipo (prendas, vajilla…), ortogonales al oficio: un
//   mismo oficio produce piezas de varias categorías (EPIC-08).
import { char, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const deletedAt = () => timestamp("deleted_at", { withTimezone: true });

export const craftTerms = pgTable("craft_terms", {
  id: uuid("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  locale: text("locale").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
});

export const techniqueTerms = pgTable(
  "technique_terms",
  {
    id: uuid("id").primaryKey(),
    craftId: uuid("craft_id")
      .notNull()
      .references(() => craftTerms.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    locale: text("locale").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  // El índice de esta restricción también sirve para listar las técnicas de un oficio (craft_id primero).
  (table) => [unique("technique_terms_craft_id_slug_unique").on(table.craftId, table.slug)],
);

export const materialTerms = pgTable("material_terms", {
  id: uuid("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  locale: text("locale").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
});

export const regionTerms = pgTable(
  "region_terms",
  {
    id: uuid("id").primaryKey(),
    countryCode: char("country_code", { length: 2 }).notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    locale: text("locale").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (table) => [unique("region_terms_country_code_slug_unique").on(table.countryCode, table.slug)],
);

export const categoryTerms = pgTable("category_terms", {
  id: uuid("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  locale: text("locale").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
});
