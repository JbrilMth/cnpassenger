import crypto from "node:crypto";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getAuth } from "@/lib/auth/server";
import { requireAdminApi } from "@/lib/auth/session";
import {
  buildE164,
  normalizeCallingCode,
  normalizeLocalPhoneNumber,
} from "@/lib/domain/format";
import {
  handleUnexpectedApiError,
  logSafeServerError,
} from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import {
  accountStatusSchema,
  adminCreateAccountSchema,
  userRoleSchema,
} from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const role = searchParams.get("role")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";

  const conditions = [];
  if (role && userRoleSchema.safeParse(role).success) {
    conditions.push(eq(profiles.role, role as typeof profiles.$inferSelect.role));
  }
  if (status && accountStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(profiles.status, status as typeof profiles.$inferSelect.status)
    );
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(profiles.username, pattern),
        ilike(profiles.fullName, pattern),
        ilike(profiles.email, pattern),
        ilike(profiles.phoneE164, pattern),
        ilike(profiles.whatsappE164, pattern),
        ilike(profiles.wechatId, pattern)
      )
    );
  }

  try {
    const rows = await db
      .select()
      .from(profiles)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(profiles.createdAt));

    return jsonNoStore({ accounts: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/accounts:GET", err);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminCreateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const data = parsed.data;
  const email = data.email.trim().toLowerCase();
  const username = data.username.trim();

  const [existingUsername] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(sql`LOWER(${profiles.username}) = LOWER(${username})`)
    .limit(1);

  if (existingUsername) {
    return jsonError("That username is already taken.", 409, {
      fieldErrors: { username: ["That username is already taken."] },
    });
  }

  const [existingEmail] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(sql`LOWER(${profiles.email}) = LOWER(${email})`)
    .limit(1);

  if (existingEmail) {
    return jsonError("An account with this email already exists.", 409, {
      fieldErrors: { email: ["An account with this email already exists."] },
    });
  }

  // Create the real identity in Neon Managed Auth using the Admin API.
  const neonAuth = getAuth();
  const generatedPassword = crypto.randomBytes(24).toString("base64url");
  const { data: createdAuth, error: authError } = await neonAuth.admin.createUser({
    email,
    name: data.fullName,
    password: generatedPassword,
    role: data.role === "admin" ? "admin" : "user",
  });

  if (authError || !createdAuth?.user?.id) {
    if (authError) {
      logSafeServerError("api/admin/accounts:createUser", authError);
    }
    return jsonError(
      "Could not create authentication identity. Verify admin permissions and try again.",
      502
    );
  }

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
    const [createdProfile] = await db
      .insert(profiles)
      .values({
        authUserId: createdAuth.user.id,
        email,
        username,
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

    // Send a sign-in / verification OTP email so the invited user can sign in with email code.
    let otpDispatched = false;
    const otpResult = await neonAuth.emailOtp
      .sendVerificationOtp({
        email,
        type: "sign-in",
      })
      .catch(() => null);
    if (otpResult && !otpResult.error) {
      otpDispatched = true;
    }

    return jsonNoStore(
      { account: createdProfile, otpDispatched },
      { status: 201 }
    );
  } catch (err) {
    // Roll back auth user if profile insertion failed
    await neonAuth.admin.removeUser({ userId: createdAuth.user.id }).catch(() => {});
    return handleUnexpectedApiError("api/admin/accounts:POST", err);
  }
}
