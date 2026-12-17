CREATE TABLE "craft_terms" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"locale" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "craft_terms_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "technique_terms" (
	"id" uuid PRIMARY KEY NOT NULL,
	"craft_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"locale" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "technique_terms_craft_id_slug_unique" UNIQUE("craft_id","slug")
);
--> statement-breakpoint
ALTER TABLE "technique_terms" ADD CONSTRAINT "technique_terms_craft_id_craft_terms_id_fk" FOREIGN KEY ("craft_id") REFERENCES "public"."craft_terms"("id") ON DELETE restrict ON UPDATE no action;