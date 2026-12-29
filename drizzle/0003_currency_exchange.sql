CREATE TYPE "public"."currency_exchange_status" AS ENUM('New', 'Contacted', 'Completed', 'Cancelled');--> statement-breakpoint
CREATE TABLE "currencies" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"short_label" text NOT NULL,
	"display_label" text NOT NULL,
	"is_base" boolean DEFAULT false NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "currencies_code_iso3" CHECK ("currencies"."code" = UPPER("currencies"."code") AND char_length("currencies"."code") = 3),
	CONSTRAINT "currencies_base_must_be_enabled" CHECK (NOT "currencies"."is_base" OR ("currencies"."code" = 'CNY' AND "currencies"."enabled" = true))
);
--> statement-breakpoint
CREATE TABLE "currency_exchange_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"idempotency_key" text,
	"source_currency_code" text NOT NULL,
	"source_currency_label" text NOT NULL,
	"source_short_label" text NOT NULL,
	"target_currency_code" text NOT NULL,
	"target_currency_label" text NOT NULL,
	"target_short_label" text NOT NULL,
	"amount_offered" numeric(16, 2) NOT NULL,
	"wechat_id" text NOT NULL,
	"whatsapp_code" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"whatsapp_e164" text NOT NULL,
	"phone_same_as_whatsapp" boolean DEFAULT false NOT NULL,
	"phone_code" text NOT NULL,
	"phone_number" text NOT NULL,
	"phone_e164" text NOT NULL,
	"status" "currency_exchange_status" DEFAULT 'New' NOT NULL,
	"first_contacted_at" timestamp with time zone,
	"admin_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "currency_exchange_requests_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "currency_exchange_requests_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "fx_amount_positive" CHECK ("currency_exchange_requests"."amount_offered" > 0),
	CONSTRAINT "fx_exactly_one_cny" CHECK (("currency_exchange_requests"."source_currency_code" = 'CNY') <> ("currency_exchange_requests"."target_currency_code" = 'CNY'))
);
--> statement-breakpoint
CREATE INDEX "currencies_enabled_idx" ON "currencies" USING btree ("enabled","is_base");--> statement-breakpoint
CREATE INDEX "fx_requests_status_created_idx" ON "currency_exchange_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "fx_requests_pair_idx" ON "currency_exchange_requests" USING btree ("source_currency_code","target_currency_code");
--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS "public"."fx_ref_seq" START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;--> statement-breakpoint
INSERT INTO "currencies" ("code", "name", "short_label", "display_label", "is_base", "enabled") VALUES
  ('CNY', 'Chinese yuan', 'RMB', 'Chinese yuan (RMB)', true, true),
  ('MAD', 'Moroccan dirham', 'MAD', 'Moroccan dirham (MAD)', false, false),
  ('USD', 'US Dollar', 'USD', 'US Dollar (USD)', false, false),
  ('EUR', 'Euro', 'EUR', 'Euro (EUR)', false, false),
  ('GBP', 'British Pound', 'GBP', 'British Pound (GBP)', false, false),
  ('AED', 'United Arab Emirates Dirham', 'AED', 'United Arab Emirates Dirham (AED)', false, false),
  ('CAD', 'Canadian Dollar', 'CAD', 'Canadian Dollar (CAD)', false, false),
  ('SAR', 'Saudi Riyal', 'SAR', 'Saudi Riyal (SAR)', false, false),
  ('JPY', 'Japanese Yen', 'JPY', 'Japanese Yen (JPY)', false, false),
  ('KRW', 'South Korean Won', 'KRW', 'South Korean Won (KRW)', false, false),
  ('SGD', 'Singapore Dollar', 'SGD', 'Singapore Dollar (SGD)', false, false),
  ('AUD', 'Australian Dollar', 'AUD', 'Australian Dollar (AUD)', false, false),
  ('TRY', 'Turkish Lira', 'TRY', 'Turkish Lira (TRY)', false, false)
ON CONFLICT ("code") DO NOTHING;
