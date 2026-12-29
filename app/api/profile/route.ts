import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles, type Profile } from "@/db/schema";
import { requireApiAuth } from "@/lib/auth/session";
import {
  buildE164,
  normalizeCallingCode,
  normalizeLocalPhoneNumber,
} from "@/lib/domain/format";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { resolveLocaleFromRequest } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import {
  profileFormSchema,
  profileUpdateSchema,
} from "@/lib/validation/schemas";

function serializeOwnProfile(profile: Profile) {
  return {
    id: profile.id,
    email: profile.email,
    username: profile.username,
    fullName: profile.fullName,
    phoneCode: profile.phoneCode,
    phoneNumber: profile.phoneNumber,
    phoneE164: profile.phoneE164,
    whatsappSameAsPhone: profile.whatsappSameAsPhone,
    whatsappCode: profile.whatsappCode,
    whatsappNumber: profile.whatsappNumber,
    whatsappE164: profile.whatsappE164,
    wechatId: profile.wechatId,
    role: profile.role,
    status: profile.status,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) {
    return auth.response;
  }

  return jsonNoStore({
    user: {
      email: auth.user.email,
      name: auth.user.name,
      emailVerified: auth.user.emailVerified,
    },
    profile: auth.profile ? serializeOwnProfile(auth.profile) : null,
  });
}

export async function POST(request: Request) {
  const locale = resolveLocaleFromRequest(request);
  const tErrors = getMessages(locale).onboarding.errors;

  const auth = await requireApiAuth();
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.emailVerified) {
    return jsonError(tErrors.emailNotVerified, 403);
  }

  if (auth.profile) {
    return jsonNoStore({
      profile: serializeOwnProfile(auth.profile),
      alreadyOnboarded: true,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(
      locale === "fr"
        ? "Corps de requête JSON invalide."
        : "Invalid JSON request body.",
      400
    );
  }

  // Strictly restrict self-registration to public roles ("traveler" | "customer")
  const parsed = profileFormSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      locale === "fr" ? tErrors.validationFailed : "Validation failed.",
      400,
      {
        fieldErrors: parsed.error.flatten().fieldErrors,
      }
    );
  }

  const data = parsed.data;
  const normalizedUsername = data.username.trim();
  const phoneCode = normalizeCallingCode(data.phoneCode);
  const phoneNumber = normalizeLocalPhoneNumber(data.phoneNumber);
  const phoneE164 = buildE164(phoneCode, phoneNumber);

  const whatsappCode = data.whatsappSameAsPhone
    ? phoneCode
    : normalizeCallingCode(data.whatsappCode);
  const whatsappNumber = data.whatsappSameAsPhone
    ? phoneNumber
    : normalizeLocalPhoneNumber(data.whatsappNumber);
  const whatsappE164 = buildE164(whatsappCode, whatsappNumber);

  try {
    const [existingUsername] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(sql`LOWER(${profiles.username}) = LOWER(${normalizedUsername})`)
      .limit(1);

    if (existingUsername) {
      return jsonError(tErrors.usernameTaken, 409, {
        fieldErrors: { username: [tErrors.usernameTaken] },
      });
    }

    const [created] = await db
      .insert(profiles)
      .values({
        authUserId: auth.user.id,
        email: auth.user.email,
        username: normalizedUsername,
        fullName: data.fullName,
        phoneCode,
        phoneNumber,
        phoneE164,
        whatsappSameAsPhone: data.whatsappSameAsPhone,
        whatsappCode,
        whatsappNumber,
        whatsappE164,
        wechatId: data.wechatId,
        role: data.role,
        status: "active",
      })
      .returning();

    return jsonNoStore(
      { profile: serializeOwnProfile(created) },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("profiles_username_lower_uidx")) {
      return jsonError(tErrors.usernameTaken, 409, {
        fieldErrors: { username: [tErrors.usernameTaken] },
      });
    }
    if (message.includes("profiles_auth_user_id_unique")) {
      const [existing] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.authUserId, auth.user.id))
        .limit(1);
      if (existing) {
        return jsonNoStore({
          profile: serializeOwnProfile(existing),
          alreadyOnboarded: true,
        });
      }
    }
    return handleUnexpectedApiError("api/profile:POST", err);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.profile) {
    return jsonError("Complete registration before updating your profile.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  // Reject attempts to alter role or account status via self-service profile editing
  if (
    body &&
    typeof body === "object" &&
    ("role" in body || "status" in body || "authUserId" in body)
  ) {
    return jsonError(
      "Role and account status cannot be modified through profile settings.",
      403
    );
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const data = parsed.data;
  const normalizedUsername = data.username.trim();
  const phoneCode = normalizeCallingCode(data.phoneCode);
  const phoneNumber = normalizeLocalPhoneNumber(data.phoneNumber);
  const phoneE164 = buildE164(phoneCode, phoneNumber);

  const whatsappCode = data.whatsappSameAsPhone
    ? phoneCode
    : normalizeCallingCode(data.whatsappCode);
  const whatsappNumber = data.whatsappSameAsPhone
    ? phoneNumber
    : normalizeLocalPhoneNumber(data.whatsappNumber);
  const whatsappE164 = buildE164(whatsappCode, whatsappNumber);

  try {
    const [conflict] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(
          sql`LOWER(${profiles.username}) = LOWER(${normalizedUsername})`,
          ne(profiles.id, auth.profile.id)
        )
      )
      .limit(1);

    if (conflict) {
      return jsonError("That username is already taken.", 409, {
        fieldErrors: { username: ["That username is already taken."] },
      });
    }

    const [updated] = await db
      .update(profiles)
      .set({
        username: normalizedUsername,
        fullName: data.fullName,
        phoneCode,
        phoneNumber,
        phoneE164,
        whatsappSameAsPhone: data.whatsappSameAsPhone,
        whatsappCode,
        whatsappNumber,
        whatsappE164,
        wechatId: data.wechatId,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, auth.profile.id))
      .returning();

    return jsonNoStore({ profile: serializeOwnProfile(updated) });
  } catch (err) {
    return handleUnexpectedApiError("api/profile:PATCH", err);
  }
}
