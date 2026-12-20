// Esquema PostgreSQL del módulo artisan-identity (EPIC-03). Propiedad de modules/artisan-identity: ningún otro
// módulo lo consulta directamente (docs/architecture/04-contratos/artisan-identity.md).
//
// - Un perfil por cuenta (Account 1:1 ArtisanProfile): `account_id` único, con FK a `users`. Si la cuenta se
//   elimina, su perfil también: la identidad digital es de la persona, no de la plataforma.
// - Estados: draft → pending_verification → published (CHECK). Solo los publicados son públicos.
// - Oficio, técnicas, materiales y región se guardan por ID estable de craft-taxonomy, sin FK entre módulos:
//   el módulo valida los IDs con la taxonomía al guardar (referencia por ID, nunca por texto).
// - `locale` (BCP 47) es el idioma original de la biografía y la historia (ADR-0004).
import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./identity";

export const ARTISAN_PROFILE_STATUSES = ["draft", "pending_verification", "published"] as const;

export const artisanProfiles = pgTable(
  "artisan_profiles",
  {
    id: uuid("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ARTISAN_PROFILE_STATUSES }).notNull().default("draft"),
    displayName: text("display_name").notNull(),
    workshopName: text("workshop_name"),
    bio: text("bio").notNull().default(""),
    story: text("story").notNull().default(""),
    locale: text("locale").notNull(),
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
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "artisan_profiles_status_check",
      sql`${table.status} in ('draft', 'pending_verification', 'published')`,
    ),
    // Un perfil publicado siempre tiene fecha de publicación.
    check(
      "artisan_profiles_published_at_check",
      sql`${table.status} <> 'published' or ${table.publishedAt} is not null`,
    ),
    // Directorio público: perfiles publicados, los más recientes primero.
    index("artisan_profiles_status_published_at_idx").on(table.status, table.publishedAt),
  ],
);
