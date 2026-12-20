CREATE TABLE "artisan_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"display_name" text NOT NULL,
	"workshop_name" text,
	"bio" text DEFAULT '' NOT NULL,
	"story" text DEFAULT '' NOT NULL,
	"locale" text NOT NULL,
	"craft_id" uuid,
	"technique_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"material_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"region_id" uuid,
	"locality" text DEFAULT '' NOT NULL,
	"community" text DEFAULT '' NOT NULL,
	"submitted_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "artisan_profiles_account_id_unique" UNIQUE("account_id"),
	CONSTRAINT "artisan_profiles_status_check" CHECK ("artisan_profiles"."status" in ('draft', 'pending_verification', 'published')),
	CONSTRAINT "artisan_profiles_published_at_check" CHECK ("artisan_profiles"."status" <> 'published' or "artisan_profiles"."published_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "artisan_profiles" ADD CONSTRAINT "artisan_profiles_account_id_users_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "artisan_profiles_status_published_at_idx" ON "artisan_profiles" USING btree ("status","published_at");