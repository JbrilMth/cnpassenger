CREATE TYPE "public"."account_status" AS ENUM('active', 'deactivated');--> statement-breakpoint
CREATE TYPE "public"."application_status" AS ENUM('Submitted', 'In Process', 'Ended', 'Failed');--> statement-breakpoint
CREATE TYPE "public"."shipment_stage" AS ENUM('assigned', 'picked_up', 'delivered', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('traveler', 'customer', 'admin');--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_user_id" text NOT NULL,
	"email" text NOT NULL,
	"username" text NOT NULL,
	"full_name" text NOT NULL,
	"phone_code" text NOT NULL,
	"phone_number" text NOT NULL,
	"phone_e164" text NOT NULL,
	"whatsapp_same_as_phone" boolean DEFAULT false NOT NULL,
	"whatsapp_code" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"whatsapp_e164" text NOT NULL,
	"wechat_id" text NOT NULL,
	"role" "user_role" NOT NULL,
	"status" "account_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_auth_user_id_unique" UNIQUE("auth_user_id")
);
--> statement-breakpoint
CREATE TABLE "requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"idempotency_key" text,
	"customer_profile_id" uuid NOT NULL,
	"pickup_country" text NOT NULL,
	"pickup_city" text NOT NULL,
	"pickup_address" text NOT NULL,
	"destination_country" text NOT NULL,
	"destination_city" text NOT NULL,
	"destination_address" text NOT NULL,
	"goods_description" text NOT NULL,
	"requested_weight_kg" numeric(10, 2) NOT NULL,
	"status" "application_status" DEFAULT 'Submitted' NOT NULL,
	"admin_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requests_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "requests_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "requests_weight_positive" CHECK ("requests"."requested_weight_kg" > 0)
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"idempotency_key" text,
	"request_id" uuid,
	"trip_id" uuid,
	"request_ref_snapshot" text NOT NULL,
	"trip_ref_snapshot" text NOT NULL,
	"route_snapshot" text NOT NULL,
	"customer_name_snapshot" text NOT NULL,
	"traveler_name_snapshot" text NOT NULL,
	"agreed_weight_kg" numeric(10, 2) NOT NULL,
	"agreed_price_per_kg_rmb" numeric(10, 2) NOT NULL,
	"base_delivery_price_rmb" numeric(12, 2) NOT NULL,
	"stage" "shipment_stage" DEFAULT 'assigned' NOT NULL,
	"cancel_reason" text,
	"needs_manual_resolution" boolean DEFAULT false NOT NULL,
	"resolution_notes" text DEFAULT '' NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"picked_up_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"canceled_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shipments_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "shipments_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "shipments_weight_positive" CHECK ("shipments"."agreed_weight_kg" > 0),
	CONSTRAINT "shipments_rate_positive" CHECK ("shipments"."agreed_price_per_kg_rmb" > 0),
	CONSTRAINT "shipments_base_price_nonnegative" CHECK ("shipments"."base_delivery_price_rmb" > 0)
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"idempotency_key" text,
	"traveler_profile_id" uuid NOT NULL,
	"departure_country" text NOT NULL,
	"departure_city" text NOT NULL,
	"receiving_address" text NOT NULL,
	"departure_date" date NOT NULL,
	"departure_flight_number" text NOT NULL,
	"receiving_cutoff_date" date NOT NULL,
	"arrival_country" text NOT NULL,
	"arrival_city" text NOT NULL,
	"arrival_date" date NOT NULL,
	"arrival_flight_number" text NOT NULL,
	"total_capacity_kg" numeric(10, 2) NOT NULL,
	"remaining_capacity_kg" numeric(10, 2) NOT NULL,
	"price_per_kg_rmb" numeric(10, 2) NOT NULL,
	"requirements" text DEFAULT '' NOT NULL,
	"status" "application_status" DEFAULT 'Submitted' NOT NULL,
	"admin_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trips_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "trips_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "trips_total_capacity_positive" CHECK ("trips"."total_capacity_kg" > 0),
	CONSTRAINT "trips_remaining_capacity_bounds" CHECK ("trips"."remaining_capacity_kg" >= 0 AND "trips"."remaining_capacity_kg" <= "trips"."total_capacity_kg"),
	CONSTRAINT "trips_price_positive" CHECK ("trips"."price_per_kg_rmb" > 0),
	CONSTRAINT "trips_cutoff_before_departure" CHECK ("trips"."receiving_cutoff_date" <= "trips"."departure_date")
);
--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_customer_profile_id_profiles_id_fk" FOREIGN KEY ("customer_profile_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_request_id_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_traveler_profile_id_profiles_id_fk" FOREIGN KEY ("traveler_profile_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_username_lower_uidx" ON "profiles" USING btree (LOWER("username"));--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_email_lower_uidx" ON "profiles" USING btree (LOWER("email"));--> statement-breakpoint
CREATE INDEX "profiles_role_status_idx" ON "profiles" USING btree ("role","status");--> statement-breakpoint
CREATE INDEX "requests_customer_idx" ON "requests" USING btree ("customer_profile_id","created_at");--> statement-breakpoint
CREATE INDEX "requests_status_idx" ON "requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "shipments_trip_idx" ON "shipments" USING btree ("trip_id","stage");--> statement-breakpoint
CREATE INDEX "shipments_request_idx" ON "shipments" USING btree ("request_id","assigned_at");--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_one_active_per_request_uidx" ON "shipments" USING btree ("request_id") WHERE "shipments"."stage" IN ('assigned', 'picked_up', 'delivered') AND "shipments"."request_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "trips_traveler_idx" ON "trips" USING btree ("traveler_profile_id","created_at");--> statement-breakpoint
CREATE INDEX "trips_status_idx" ON "trips" USING btree ("status","departure_date");