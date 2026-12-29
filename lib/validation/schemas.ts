import { z } from "zod";
import {
  EXCHANGE_AMOUNT_SIDES,
  EXCHANGE_STATUSES,
  ISO_CURRENCIES_BY_CODE,
} from "@/lib/constants/currencies";
import { ISO_COUNTRIES_BY_CODE } from "@/lib/constants/iso-countries";
import { APPLICATION_STATUSES, SHIPMENT_STAGES } from "@/lib/constants/locations";
import { parseLocalizedPositiveDecimal } from "@/lib/i18n/config";

const positiveDecimalField = (label: string, max = 100000) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), {
      message: `${label} must be a positive number with up to 2 decimal places.`,
    })
    .refine((v) => Number(v) > 0 && Number(v) <= max, {
      message: `${label} must be greater than 0 and at most ${max}.`,
    });

const isoDateField = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be a valid YYYY-MM-DD date.`);

const callingCodeField = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\+?\d{1,4}$/, `${label} calling code must be 1 to 4 digits.`);

const phoneDigitsField = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .refine((v) => /^\d{5,15}$/.test(v), {
      message: `${label} must contain 5 to 15 digits.`,
    });

export const publicRoleSchema = z.enum(["traveler", "customer"]);
export const userRoleSchema = z.enum(["traveler", "customer", "admin"]);
export const accountStatusSchema = z.enum(["active", "deactivated"]);
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);
export const shipmentStageSchema = z.enum(SHIPMENT_STAGES);

export const profileFormSchema = z
  .object({
    role: publicRoleSchema,
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(32, "Username must be at most 32 characters.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Username can only contain letters, numbers, dots, underscores, and hyphens."
      ),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name is required.")
      .max(120, "Full name is too long."),
    phoneCode: callingCodeField("Phone"),
    phoneNumber: phoneDigitsField("Phone number"),
    whatsappSameAsPhone: z.boolean().default(false),
    whatsappCode: z.string().trim().optional().default(""),
    whatsappNumber: z.string().trim().optional().default(""),
    wechatId: z
      .string()
      .trim()
      .min(2, "WeChat ID is required.")
      .max(64, "WeChat ID must be at most 64 characters.")
      .regex(/^[^\s]+$/, "WeChat ID cannot contain spaces."),
  })
  .superRefine((val, ctx) => {
    if (!val.whatsappSameAsPhone) {
      if (!/^\+?\d{1,4}$/.test(val.whatsappCode.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappCode"],
          message: "WhatsApp calling code must be 1 to 4 digits.",
        });
      }
      const digits = val.whatsappNumber.replace(/[\s()-]/g, "");
      if (!/^\d{5,15}$/.test(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappNumber"],
          message: "WhatsApp number must contain 5 to 15 digits.",
        });
      }
    }
  });

export const profileUpdateSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .max(32, "Username must be at most 32 characters.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Username can only contain letters, numbers, dots, underscores, and hyphens."
      ),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name is required.")
      .max(120, "Full name is too long."),
    phoneCode: callingCodeField("Phone"),
    phoneNumber: phoneDigitsField("Phone number"),
    whatsappSameAsPhone: z.boolean().default(false),
    whatsappCode: z.string().trim().optional().default(""),
    whatsappNumber: z.string().trim().optional().default(""),
    wechatId: z
      .string()
      .trim()
      .min(2, "WeChat ID is required.")
      .max(64, "WeChat ID must be at most 64 characters.")
      .regex(/^[^\s]+$/, "WeChat ID cannot contain spaces."),
  })
  .superRefine((val, ctx) => {
    if (!val.whatsappSameAsPhone) {
      if (!/^\+?\d{1,4}$/.test(val.whatsappCode.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappCode"],
          message: "WhatsApp calling code must be 1 to 4 digits.",
        });
      }
      const digits = val.whatsappNumber.replace(/[\s()-]/g, "");
      if (!/^\d{5,15}$/.test(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappNumber"],
          message: "WhatsApp number must contain 5 to 15 digits.",
        });
      }
    }
  });

export const tripCreateSchema = z
  .object({
    departureCountry: z.string().trim().min(2, "Departure country is required.").max(100),
    departureCity: z.string().trim().min(1, "Departure city is required.").max(100),
    receivingAddress: z
      .string()
      .trim()
      .min(5, "Full receiving address is required.")
      .max(500),
    departureDate: isoDateField("Departure flight date"),
    departureFlightNumber: z
      .string()
      .trim()
      .min(2, "Departure flight number is required.")
      .max(32),
    receivingCutoffDate: isoDateField("Last receiving date"),
    arrivalCountry: z.string().trim().min(2, "Arrival country is required.").max(100),
    arrivalCity: z.string().trim().min(1, "Arrival city is required.").max(100),
    arrivalDate: isoDateField("Arrival flight date"),
    arrivalFlightNumber: z
      .string()
      .trim()
      .min(2, "Arrival flight number is required.")
      .max(32),
    totalCapacityKg: positiveDecimalField("Available luggage capacity (kg)", 500),
    pricePerKgRmb: positiveDecimalField("Price per kg (RMB)", 50000),
    requirements: z.string().trim().max(1000).optional().default(""),
    idempotencyKey: z.string().trim().max(100).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.receivingCutoffDate > val.departureDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["receivingCutoffDate"],
        message: "Last date to receive goods must be on or before the departure date.",
      });
    }
    if (val.arrivalDate < val.departureDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["arrivalDate"],
        message: "Arrival date cannot be earlier than the departure date.",
      });
    }
  });

export const requestCreateSchema = z.object({
  pickupCountry: z.string().trim().min(2, "Pickup country is required.").max(100),
  pickupCity: z.string().trim().min(1, "Pickup city is required.").max(100),
  pickupAddress: z.string().trim().min(5, "Pickup address is required.").max(500),
  destinationCountry: z
    .string()
    .trim()
    .min(2, "Destination country is required.")
    .max(100),
  destinationCity: z.string().trim().min(1, "Destination city is required.").max(100),
  destinationAddress: z
    .string()
    .trim()
    .min(5, "Full delivery address is required.")
    .max(500),
  goodsDescription: z
    .string()
    .trim()
    .min(3, "Goods description is required.")
    .max(1000),
  requestedWeightKg: positiveDecimalField("Requested weight (kg)", 500),
  idempotencyKey: z.string().trim().max(100).optional(),
});

export const assignShipmentSchema = z.object({
  requestId: z.string().uuid("Invalid request ID."),
  tripId: z.string().uuid("Invalid trip ID."),
  agreedWeightKg: positiveDecimalField("Agreed weight (kg)", 500),
  agreedPricePerKgRmb: positiveDecimalField("Agreed rate (RMB/kg)", 50000),
  idempotencyKey: z.string().trim().max(100).optional(),
});

export const shipmentActionSchema = z.object({
  action: z.enum(["mark_picked_up", "mark_delivered", "cancel_before_pickup", "update_resolution"]),
  cancelReason: z.string().trim().max(500).optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
  needsManualResolution: z.boolean().optional(),
});

export const adminTripUpdateSchema = z
  .object({
    departureCountry: z.string().trim().min(2).max(100).optional(),
    departureCity: z.string().trim().min(1).max(100).optional(),
    receivingAddress: z.string().trim().min(5).max(500).optional(),
    departureDate: isoDateField("Departure flight date").optional(),
    departureFlightNumber: z.string().trim().min(2).max(32).optional(),
    receivingCutoffDate: isoDateField("Last receiving date").optional(),
    arrivalCountry: z.string().trim().min(2).max(100).optional(),
    arrivalCity: z.string().trim().min(1).max(100).optional(),
    arrivalDate: isoDateField("Arrival flight date").optional(),
    arrivalFlightNumber: z.string().trim().min(2).max(32).optional(),
    totalCapacityKg: positiveDecimalField("Total capacity (kg)", 500).optional(),
    pricePerKgRmb: positiveDecimalField("Price per kg (RMB)", 50000).optional(),
    requirements: z.string().trim().max(1000).optional(),
    status: applicationStatusSchema.optional(),
    adminNotes: z.string().max(4000).optional(),
    releaseUnpickedShipments: z.boolean().optional(),
  });

export const adminRequestUpdateSchema = z.object({
  pickupCountry: z.string().trim().min(2).max(100).optional(),
  pickupCity: z.string().trim().min(1).max(100).optional(),
  pickupAddress: z.string().trim().min(5).max(500).optional(),
  destinationCountry: z.string().trim().min(2).max(100).optional(),
  destinationCity: z.string().trim().min(1).max(100).optional(),
  destinationAddress: z.string().trim().min(5).max(500).optional(),
  goodsDescription: z.string().trim().min(3).max(1000).optional(),
  requestedWeightKg: positiveDecimalField("Requested weight (kg)", 500).optional(),
  status: applicationStatusSchema.optional(),
  adminNotes: z.string().max(4000).optional(),
});

export const adminCreateAccountSchema = z
  .object({
    email: z.string().trim().email("Valid email is required."),
    role: userRoleSchema,
    username: z
      .string()
      .trim()
      .min(3)
      .max(32)
      .regex(/^[a-zA-Z0-9._-]+$/),
    fullName: z.string().trim().min(2).max(120),
    phoneCode: callingCodeField("Phone"),
    phoneNumber: phoneDigitsField("Phone number"),
    whatsappSameAsPhone: z.boolean().default(false),
    whatsappCode: z.string().trim().optional().default(""),
    whatsappNumber: z.string().trim().optional().default(""),
    wechatId: z.string().trim().min(2).max(64).regex(/^[^\s]+$/),
  })
  .superRefine((val, ctx) => {
    if (!val.whatsappSameAsPhone) {
      if (!/^\+?\d{1,4}$/.test(val.whatsappCode.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappCode"],
          message: "WhatsApp calling code must be 1 to 4 digits.",
        });
      }
      const digits = val.whatsappNumber.replace(/[\s()-]/g, "");
      if (!/^\d{5,15}$/.test(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappNumber"],
          message: "WhatsApp number must contain 5 to 15 digits.",
        });
      }
    }
  });

export const adminUpdateAccountSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9._-]+$/)
    .optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  phoneCode: callingCodeField("Phone").optional(),
  phoneNumber: phoneDigitsField("Phone number").optional(),
  whatsappSameAsPhone: z.boolean().optional(),
  whatsappCode: z.string().trim().optional(),
  whatsappNumber: z.string().trim().optional(),
  wechatId: z.string().trim().min(2).max(64).regex(/^[^\s]+$/).optional(),
  role: userRoleSchema.optional(),
  status: accountStatusSchema.optional(),
});

export const adminCreateCountrySchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z]{2}$/.test(v) && ISO_COUNTRIES_BY_CODE.has(v), {
      message: "Select a valid official country and ISO-2 code.",
    }),
  enabled: z.boolean().optional().default(true),
});

export const adminUpdateCountrySchema = z.object({
  enabled: z.boolean(),
});

export const exchangeStatusSchema = z.enum(EXCHANGE_STATUSES);

export const currencyExchangeCreateSchema = z
  .object({
    sourceCurrencyCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => v.length === 3, "Select a valid currency."),
    targetCurrencyCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => v.length === 3, "Select a valid currency."),
    amountSide: z.enum(EXCHANGE_AMOUNT_SIDES).optional().default("have"),
    amountOffered: z
      .union([z.string(), z.number()])
      .transform((v) => {
        const raw = String(v).trim();
        const parsed = parseLocalizedPositiveDecimal(raw);
        if (parsed) return parsed;
        const compact = raw.replace(/[\s\u00A0\u202F']/g, "");
        if (/^0+([.,]0{1,2})?$/.test(compact)) return "0";
        return raw;
      })
      .refine((v) => /^\d{1,14}(\.\d{1,2})?$/.test(v), {
        message: "Amount must be a positive number with up to 2 decimal places.",
      })
      .refine(
        (v) => {
          const [w, f = ""] = v.split(".");
          return BigInt(w) > BigInt(0) || BigInt(f.padEnd(2, "0")) > BigInt(0);
        },
        { message: "Amount must be greater than 0." }
      ),
    wechatId: z
      .string()
      .trim()
      .min(2, "WeChat ID is required.")
      .max(64, "WeChat ID must be at most 64 characters.")
      .regex(/^[^\s]+$/, "WeChat ID cannot contain spaces."),
    whatsappCode: callingCodeField("WhatsApp"),
    whatsappNumber: phoneDigitsField("WhatsApp number"),
    phoneSameAsWhatsapp: z.boolean().default(false),
    phoneCode: z.string().trim().optional().default(""),
    phoneNumber: z.string().trim().optional().default(""),
    idempotencyKey: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9_-]{16,100}$/,
        "Invalid submission token."
      )
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.phoneSameAsWhatsapp) {
      if (!/^\+?\d{1,4}$/.test(val.phoneCode.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phoneCode"],
          message: "Phone calling code must be 1 to 4 digits.",
        });
      }
      const digits = val.phoneNumber.replace(/[\s()-]/g, "");
      if (!/^\d{5,15}$/.test(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phoneNumber"],
          message: "Phone number must contain 5 to 15 digits.",
        });
      }
    }
  });

export const adminCurrencyExchangeUpdateSchema = z.object({
  action: z.enum(["mark_contacted"]).optional(),
  status: exchangeStatusSchema.optional(),
  adminNotes: z.string().max(4000).optional(),
});

export const adminCreateCurrencySchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z]{3}$/.test(v) && ISO_CURRENCIES_BY_CODE.has(v), {
      message: "Select a valid official ISO-4217 currency code.",
    }),
  enabled: z.boolean().optional().default(true),
});

export const adminUpdateCurrencySchema = z.object({
  enabled: z.boolean(),
});
