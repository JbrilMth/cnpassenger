import { and, eq, ne, sql } from "drizzle-orm";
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
  deleteProfileSafe,
  DomainError,
  getDeleteImpact,
} from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminUpdateAccountSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Account not found.", 404);

  try {
    const [account] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);

    if (!account) return jsonError("Account not found.", 404);

    const deleteImpact = await getDeleteImpact(db, "profile", id);

    return jsonNoStore({ account, deleteImpact });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/accounts/[id]:GET", err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Account not found.", 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminUpdateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const [current] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);

    if (!current) return jsonError("Account not found.", 404);

    const data = parsed.data;
    const nextRole = data.role ?? current.role;
    const nextStatus = data.status ?? current.status;

    // Protect against removing or deactivating the last active admin
    if (
      current.role === "admin" &&
      current.status === "active" &&
      (nextRole !== "admin" || nextStatus !== "active")
    ) {
      const otherAdmins = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            eq(profiles.role, "admin"),
            eq(profiles.status, "active"),
            ne(profiles.id, current.id)
          )
        );
      if (otherAdmins.length === 0) {
        return jsonError(
          "Cannot deactivate or demote the last active admin account.",
          409,
          { code: "LAST_ADMIN_PROTECTED" }
        );
      }
    }

    if (data.username) {
      const [conflict] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            sql`LOWER(${profiles.username}) = LOWER(${data.username.trim()})`,
            ne(profiles.id, current.id)
          )
        )
        .limit(1);
      if (conflict) {
        return jsonError("That username is already taken.", 409, {
          fieldErrors: { username: ["That username is already taken."] },
        });
      }
    }

    const phoneCode = data.phoneCode
      ? normalizeCallingCode(data.phoneCode)
      : current.phoneCode;
    const phoneNumber = data.phoneNumber
      ? normalizeLocalPhoneNumber(data.phoneNumber)
      : current.phoneNumber;
    const phoneE164 = buildE164(phoneCode, phoneNumber);

    const whatsappSameAsPhone =
      data.whatsappSameAsPhone ?? current.whatsappSameAsPhone;
    const whatsappCode = whatsappSameAsPhone
      ? phoneCode
      : data.whatsappCode
        ? normalizeCallingCode(data.whatsappCode)
        : current.whatsappCode;
    const whatsappNumber = whatsappSameAsPhone
      ? phoneNumber
      : data.whatsappNumber
        ? normalizeLocalPhoneNumber(data.whatsappNumber)
        : current.whatsappNumber;
    const whatsappE164 = buildE164(whatsappCode, whatsappNumber);

    const [updated] = await db
      .update(profiles)
      .set({
        username: data.username?.trim() ?? current.username,
        fullName: data.fullName ?? current.fullName,
        phoneCode,
        phoneNumber,
        phoneE164,
        whatsappSameAsPhone,
        whatsappCode,
        whatsappNumber,
        whatsappE164,
        wechatId: data.wechatId ?? current.wechatId,
        role: nextRole,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, current.id))
      .returning();

    // Keep Neon Auth identity consistent with application profile
    const neonAuth = getAuth();
    if (data.fullName && data.fullName !== current.fullName) {
      await neonAuth.admin
        .updateUser({
          userId: current.authUserId,
          data: { name: data.fullName },
        })
        .catch(() => {});
    }
    if (data.role && data.role !== current.role) {
      await neonAuth.admin
        .setRole({
          userId: current.authUserId,
          role: nextRole === "admin" ? "admin" : "user",
        })
        .catch(() => {});
      if (current.role === "admin" && nextRole !== "admin") {
        await neonAuth.admin
          .revokeUserSessions({ userId: current.authUserId })
          .catch(() => {});
      }
    }
    if (data.status && data.status !== current.status) {
      if (nextStatus === "deactivated") {
        await neonAuth.admin
          .banUser({
            userId: current.authUserId,
            banReason: "Deactivated by CNPassengers admin",
          })
          .catch(() => {});
        await neonAuth.admin
          .revokeUserSessions({ userId: current.authUserId })
          .catch(() => {});
      } else {
        await neonAuth.admin
          .unbanUser({ userId: current.authUserId })
          .catch(() => {});
      }
    }

    return jsonNoStore({ account: updated });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/accounts/[id]:PATCH", err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Account not found.", 404);

  try {
    const deletedProfile = await deleteProfileSafe(db, id);
    const neonAuth = getAuth();
    await neonAuth.admin
      .revokeUserSessions({ userId: deletedProfile.authUserId })
      .catch(() => {});
    await neonAuth.admin
      .removeUser({ userId: deletedProfile.authUserId })
      .catch(() => {});
    return jsonNoStore({ deleted: true });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, { code: err.code });
    }
    return handleUnexpectedApiError("api/admin/accounts/[id]:DELETE", err);
  }
}
