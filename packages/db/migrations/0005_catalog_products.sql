CREATE TABLE "product_images" (
	"id" uuid PRIMARY KEY NOT NULL,
	"product_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"content_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_images_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "product_images_content_type_check" CHECK ("product_images"."content_type" in ('image/jpeg','image/png','image/webp')),
	CONSTRAINT "product_images_size_check" CHECK ("product_images"."byte_size" > 0 and "product_images"."width" > 0 and "product_images"."height" > 0 and "product_images"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY NOT NULL,
	"artisan_profile_id" uuid NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"story" text DEFAULT '' NOT NULL,
	"locale" text NOT NULL,
	"category_id" uuid,
	"craft_id" uuid,
	"technique_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"material_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"region_id" uuid,
	"locality" text DEFAULT '' NOT NULL,
	"community" text DEFAULT '' NOT NULL,
	"price_amount" bigint,
	"price_currency" char(3),
	"availability" text DEFAULT 'ready_to_ship' NOT NULL,
	"stock" integer,
	"lead_time_min_days" integer,
	"lead_time_max_days" integer,
	"search_text" text DEFAULT '' NOT NULL,
	"published_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "products_status_check" CHECK ("products"."status" in ('draft','published','archived')),
	CONSTRAINT "products_availability_check" CHECK ("products"."availability" in ('ready_to_ship','made_to_order')),
	CONSTRAINT "products_price_check" CHECK (("products"."price_amount" is null and "products"."price_currency" is null) or ("products"."price_amount" is not null and "products"."price_currency" is not null and "products"."price_amount" > 0 and "products"."price_currency" ~ '^[A-Z]{3}$')),
	CONSTRAINT "products_stock_check" CHECK ("products"."stock" is null or "products"."stock" >= 0),
	CONSTRAINT "products_lead_time_check" CHECK (("products"."lead_time_min_days" is null or "products"."lead_time_min_days" between 1 and 365) and ("products"."lead_time_max_days" is null or "products"."lead_time_max_days" between 1 and 365) and ("products"."lead_time_min_days" is null or "products"."lead_time_max_days" is null or "products"."lead_time_max_days" >= "products"."lead_time_min_days")),
	CONSTRAINT "products_availability_mode_check" CHECK (("products"."availability" = 'ready_to_ship' and "products"."lead_time_min_days" is null and "products"."lead_time_max_days" is null) or ("products"."availability" = 'made_to_order' and "products"."stock" is null)),
	CONSTRAINT "products_published_check" CHECK ("products"."status" <> 'published' or ("products"."published_at" is not null and "products"."price_amount" is not null and "products"."category_id" is not null and ("products"."availability" = 'made_to_order' or "products"."stock" is not null))),
	CONSTRAINT "products_archived_check" CHECK ("products"."status" <> 'archived' or "products"."archived_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_artisan_profile_id_artisan_profiles_id_fk" FOREIGN KEY ("artisan_profile_id") REFERENCES "public"."artisan_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_images_product_id_position_idx" ON "product_images" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "products_status_published_at_idx" ON "products" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "products_artisan_profile_id_idx" ON "products" USING btree ("artisan_profile_id");--> statement-breakpoint
CREATE INDEX "products_material_ids_idx" ON "products" USING gin ("material_ids");--> statement-breakpoint
CREATE INDEX "products_technique_ids_idx" ON "products" USING gin ("technique_ids");