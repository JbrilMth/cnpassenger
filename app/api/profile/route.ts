import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requireApiAuth } from "@/lib/auth/session";
import { buildE164, normalizeCallingCode, normalizeLocalPhoneNumber } from "@/lib/domain/format";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { profileFormSchema, profileUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) {
    return auth.response;
  }

  return jsonNoStore({
    user: auth.user,
    profile: auth.profile,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.emailVerified) {
    return jsonError("Please verify your email address before completing registration.", 403);
  }

  if (auth.profile) {
    return jsonNoStore({
      profile: auth.profile,
      alreadyOnboarded: true,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = profileFormSchema.safeParse(body);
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

  const [existingUsername] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(sql`LOWER(${profiles.username}) = LOWER(${normalizedUsername})`)
    .limit(1);

  if (existingUsername) {
    return jsonError("That username is already taken. Please choose another.", 409, {
      fieldErrors: { username: ["That username is already taken."] },
    });
  }

  try {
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

    return jsonNoStore({ profile: created }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("profiles_username_lower_uidx")) {
      return jsonError("That username is already taken.", 409, {
        fieldErrors: { username: ["That username is already taken."] },
      });
    }
    if (message.includes("profiles_auth_user_id_unique")) {
      const [existing] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.authUserId, auth.user.id))
        .limit(1);
      if (existing) {
        return jsonNoStore({ profile: existing, alreadyOnboarded: true });
      }
    }
    throw err;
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

  return jsonNoStore({ profile: updated });
}
