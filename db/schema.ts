import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "traveler",
  "customer",
  "admin",
]);

export const accountStatusEnum = pgEnum("account_status", [
  "active",
  "deactivated",
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "Submitted",
  "In Process",
  "Ended",
  "Failed",
]);

export const shipmentStageEnum = pgEnum("shipment_stage", [
  "assigned",
  "picked_up",
  "delivered",
  "canceled",
]);

export const currencyExchangeStatusEnum = pgEnum("currency_exchange_status", [
  "New",
  "Contacted",
  "Completed",
  "Cancelled",
]);

export const exchangeAmountSideEnum = pgEnum("exchange_amount_side", [
  "have",
  "want",
]);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authUserId: text("auth_user_id").notNull().unique(),
    email: text("email").notNull(),
    username: text("username").notNull(),
    fullName: text("full_name").notNull(),
    phoneCode: text("phone_code").notNull(),
    phoneNumber: text("phone_number").notNull(),
    phoneE164: text("phone_e164").notNull(),
    whatsappSameAsPhone: boolean("whatsapp_same_as_phone")
      .notNull()
      .default(false),
    whatsappCode: text("whatsapp_code").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    whatsappE164: text("whatsapp_e164").notNull(),
    wechatId: text("wechat_id").notNull(),
    role: userRoleEnum("role").notNull(),
    status: accountStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("profiles_username_lower_uidx").on(
      sql`LOWER(${table.username})`
    ),
    uniqueIndex("profiles_email_lower_uidx").on(sql`LOWER(${table.email})`),
    index("profiles_role_status_idx").on(table.role, table.status),
  ]
);

export const countries = pgTable(
  "countries",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    isHome: boolean("is_home").notNull().default(false),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("countries_enabled_idx").on(table.enabled, table.isHome),
    check(
      "countries_code_iso2",
      sql`${table.code} = UPPER(${table.code}) AND char_length(${table.code}) = 2`
    ),
    check(
      "countries_home_must_be_enabled",
      sql`NOT ${table.isHome} OR (${table.code} = 'CN' AND ${table.enabled} = true)`
    ),
  ]
);

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    idempotencyKey: text("idempotency_key").unique(),
    travelerProfileId: uuid("traveler_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    departureCountry: text("departure_country").notNull(),
    departureCountryCode: text("departure_country_code"),
    departureCity: text("departure_city").notNull(),
    receivingAddress: text("receiving_address").notNull(),
    departureDate: date("departure_date", { mode: "string" }).notNull(),
    departureFlightNumber: text("departure_flight_number").notNull(),
    receivingCutoffDate: date("receiving_cutoff_date", {
      mode: "string",
    }).notNull(),
    arrivalCountry: text("arrival_country").notNull(),
    arrivalCountryCode: text("arrival_country_code"),
    arrivalCity: text("arrival_city").notNull(),
    arrivalDate: date("arrival_date", { mode: "string" }).notNull(),
    arrivalFlightNumber: text("arrival_flight_number").notNull(),
    totalCapacityKg: numeric("total_capacity_kg", {
      precision: 10,
      scale: 2,
    }).notNull(),
    remainingCapacityKg: numeric("remaining_capacity_kg", {
      precision: 10,
      scale: 2,
    }).notNull(),
    pricePerKgRmb: numeric("price_per_kg_rmb", {
      precision: 10,
      scale: 2,
    }).notNull(),
    requirements: text("requirements").notNull().default(""),
    status: applicationStatusEnum("status").notNull().default("Submitted"),
    routeReviewRequired: boolean("route_review_required")
      .notNull()
      .default(false),
    routeReviewReason: text("route_review_reason"),
    adminNotes: text("admin_notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("trips_traveler_idx").on(table.travelerProfileId, table.createdAt),
    index("trips_status_idx").on(table.status, table.departureDate),
    check(
      "trips_total_capacity_positive",
      sql`${table.totalCapacityKg} > 0`
    ),
    check(
      "trips_remaining_capacity_bounds",
      sql`${table.remainingCapacityKg} >= 0 AND ${table.remainingCapacityKg} <= ${table.totalCapacityKg}`
    ),
    check("trips_price_positive", sql`${table.pricePerKgRmb} > 0`),
    check(
      "trips_cutoff_before_departure",
      sql`${table.receivingCutoffDate} <= ${table.departureDate}`
    ),
  ]
);

export const requests = pgTable(
  "requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    idempotencyKey: text("idempotency_key").unique(),
    customerProfileId: uuid("customer_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    pickupCountry: text("pickup_country").notNull(),
    pickupCountryCode: text("pickup_country_code"),
    pickupCity: text("pickup_city").notNull(),
    pickupAddress: text("pickup_address").notNull(),
    destinationCountry: text("destination_country").notNull(),
    destinationCountryCode: text("destination_country_code"),
    destinationCity: text("destination_city").notNull(),
    destinationAddress: text("destination_address").notNull(),
    goodsDescription: text("goods_description").notNull(),
    requestedWeightKg: numeric("requested_weight_kg", {
      precision: 10,
      scale: 2,
    }).notNull(),
    status: applicationStatusEnum("status").notNull().default("Submitted"),
    routeReviewRequired: boolean("route_review_required")
      .notNull()
      .default(false),
    routeReviewReason: text("route_review_reason"),
    adminNotes: text("admin_notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("requests_customer_idx").on(table.customerProfileId, table.createdAt),
    index("requests_status_idx").on(table.status, table.createdAt),
    check(
      "requests_weight_positive",
      sql`${table.requestedWeightKg} > 0`
    ),
  ]
);

export const shipments = pgTable(
  "shipments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    idempotencyKey: text("idempotency_key").unique(),
    requestId: uuid("request_id").references(() => requests.id, {
      onDelete: "set null",
    }),
    tripId: uuid("trip_id").references(() => trips.id, {
      onDelete: "set null",
    }),
    requestRefSnapshot: text("request_ref_snapshot").notNull(),
    tripRefSnapshot: text("trip_ref_snapshot").notNull(),
    routeSnapshot: text("route_snapshot").notNull(),
    customerNameSnapshot: text("customer_name_snapshot").notNull(),
    travelerNameSnapshot: text("traveler_name_snapshot").notNull(),
    agreedWeightKg: numeric("agreed_weight_kg", {
      precision: 10,
      scale: 2,
    }).notNull(),
    agreedPricePerKgRmb: numeric("agreed_price_per_kg_rmb", {
      precision: 10,
      scale: 2,
    }).notNull(),
    baseDeliveryPriceRmb: numeric("base_delivery_price_rmb", {
      precision: 12,
      scale: 2,
    }).notNull(),
    stage: shipmentStageEnum("stage").notNull().default("assigned"),
    cancelReason: text("cancel_reason"),
    needsManualResolution: boolean("needs_manual_resolution")
      .notNull()
      .default(false),
    resolutionNotes: text("resolution_notes").notNull().default(""),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    canceledAt: timestamp("canceled_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("shipments_trip_idx").on(table.tripId, table.stage),
    index("shipments_request_idx").on(table.requestId, table.assignedAt),
    uniqueIndex("shipments_one_active_per_request_uidx")
      .on(table.requestId)
      .where(
        sql`${table.stage} IN ('assigned', 'picked_up', 'delivered') AND ${table.requestId} IS NOT NULL`
      ),
    check("shipments_weight_positive", sql`${table.agreedWeightKg} > 0`),
    check("shipments_rate_positive", sql`${table.agreedPricePerKgRmb} > 0`),
    check(
      "shipments_base_price_nonnegative",
      sql`${table.baseDeliveryPriceRmb} > 0`
    ),
  ]
);

export const currencies = pgTable(
  "currencies",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    shortLabel: text("short_label").notNull(),
    displayLabel: text("display_label").notNull(),
    isBase: boolean("is_base").notNull().default(false),
    enabled: boolean("enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("currencies_enabled_idx").on(table.enabled, table.isBase),
    check(
      "currencies_code_iso3",
      sql`${table.code} = UPPER(${table.code}) AND char_length(${table.code}) = 3`
    ),
    check(
      "currencies_base_must_be_enabled",
      sql`NOT ${table.isBase} OR (${table.code} = 'CNY' AND ${table.enabled} = true)`
    ),
  ]
);

export const currencyExchangeRequests = pgTable(
  "currency_exchange_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    idempotencyKey: text("idempotency_key").unique(),
    sourceCurrencyCode: text("source_currency_code").notNull(),
    sourceCurrencyLabel: text("source_currency_label").notNull(),
    sourceShortLabel: text("source_short_label").notNull(),
    targetCurrencyCode: text("target_currency_code").notNull(),
    targetCurrencyLabel: text("target_currency_label").notNull(),
    targetShortLabel: text("target_short_label").notNull(),
    amountOffered: numeric("amount_offered", {
      precision: 16,
      scale: 2,
    }).notNull(),
    amountSide: exchangeAmountSideEnum("amount_side")
      .notNull()
      .default("have"),
    amountCurrencyCode: text("amount_currency_code").notNull(),
    amountShortLabel: text("amount_short_label").notNull(),
    wechatId: text("wechat_id").notNull(),
    whatsappCode: text("whatsapp_code").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    whatsappE164: text("whatsapp_e164").notNull(),
    phoneSameAsWhatsapp: boolean("phone_same_as_whatsapp")
      .notNull()
      .default(false),
    phoneCode: text("phone_code").notNull(),
    phoneNumber: text("phone_number").notNull(),
    phoneE164: text("phone_e164").notNull(),
    status: currencyExchangeStatusEnum("status").notNull().default("New"),
    firstContactedAt: timestamp("first_contacted_at", { withTimezone: true }),
    adminNotes: text("admin_notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("fx_requests_status_created_idx").on(table.status, table.createdAt),
    index("fx_requests_pair_idx").on(
      table.sourceCurrencyCode,
      table.targetCurrencyCode
    ),
    check("fx_amount_positive", sql`${table.amountOffered} > 0`),
    check(
      "fx_exactly_one_cny",
      sql`(${table.sourceCurrencyCode} = 'CNY') <> (${table.targetCurrencyCode} = 'CNY')`
    ),
    check(
      "fx_amount_currency_matches_side",
      sql`(${table.amountSide} = 'have' AND ${table.amountCurrencyCode} = ${table.sourceCurrencyCode}) OR (${table.amountSide} = 'want' AND ${table.amountCurrencyCode} = ${table.targetCurrencyCode})`
    ),
  ]
);

export type Currency = typeof currencies.$inferSelect;
export type NewCurrency = typeof currencies.$inferInsert;
export type CurrencyExchangeRequest =
  typeof currencyExchangeRequests.$inferSelect;
export type NewCurrencyExchangeRequest =
  typeof currencyExchangeRequests.$inferInsert;
export type Country = typeof countries.$inferSelect;
export type NewCountry = typeof countries.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type Trip = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;
export type DeliveryRequest = typeof requests.$inferSelect;
export type NewDeliveryRequest = typeof requests.$inferInsert;
export type Shipment = typeof shipments.$inferSelect;
export type NewShipment = typeof shipments.$inferInsert;

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type AccountStatus = (typeof accountStatusEnum.enumValues)[number];
export type ApplicationStatus = (typeof applicationStatusEnum.enumValues)[number];
export type ShipmentStage = (typeof shipmentStageEnum.enumValues)[number];
export type CurrencyExchangeStatus =
  (typeof currencyExchangeStatusEnum.enumValues)[number];
export type ExchangeAmountSide =
  (typeof exchangeAmountSideEnum.enumValues)[number];
