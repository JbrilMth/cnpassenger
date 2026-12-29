CREATE TYPE "public"."exchange_amount_side" AS ENUM('have', 'want');--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ADD COLUMN "amount_side" "exchange_amount_side" DEFAULT 'have' NOT NULL;--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ADD COLUMN "amount_currency_code" text;--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ADD COLUMN "amount_short_label" text;--> statement-breakpoint
UPDATE "currency_exchange_requests" SET "amount_currency_code" = "source_currency_code", "amount_short_label" = "source_short_label" WHERE "amount_currency_code" IS NULL OR "amount_short_label" IS NULL;--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ALTER COLUMN "amount_currency_code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ALTER COLUMN "amount_short_label" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "currency_exchange_requests" ADD CONSTRAINT "fx_amount_currency_matches_side" CHECK (("currency_exchange_requests"."amount_side" = 'have' AND "currency_exchange_requests"."amount_currency_code" = "currency_exchange_requests"."source_currency_code") OR ("currency_exchange_requests"."amount_side" = 'want' AND "currency_exchange_requests"."amount_currency_code" = "currency_exchange_requests"."target_currency_code"));