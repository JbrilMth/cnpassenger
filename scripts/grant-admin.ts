import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../db/schema";

config({ path: ".env.local" });

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--") continue;
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    } else if (!args["user-id"]) {
      args["user-id"] = token;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const authUserId = args["user-id"]?.trim();

  if (!authUserId) {
    console.error(
      "Usage: pnpm admin:grant -- --user-id <NEON_AUTH_USER_ID> [--username owner] [--full-name \"Owner Name\"]"
    );
    process.exit(1);
  }

  const connectionString = process.env.DATABASE_URL || process.env.DATABASE_URL_POOLED;
  if (!connectionString) {
    console.error("Error: DATABASE_URL (or DATABASE_URL_POOLED) is not set in .env.local");
    process.exit(1);
  }

  const pool = new Pool({ connectionString });
  const db = drizzle({ client: pool, schema });

  try {
    // Verify the immutable auth user ID exists and has a verified email in neon_auth."user"
    const authLookup = await pool.query<{
      id: string;
      email: string;
      name: string | null;
      emailVerified: boolean;
    }>(
      `SELECT id, email, name, "emailVerified" FROM neon_auth."user" WHERE id = $1 LIMIT 1`,
      [authUserId]
    );

    const authUser = authLookup.rows[0];
    if (!authUser) {
      console.error(
        `Error: No verified Neon Auth user found with id "${authUserId}" in neon_auth."user". Sign up and verify email first.`
      );
      process.exit(1);
    }

    if (!authUser.emailVerified) {
      console.error(
        `Error: User "${authUserId}" (${authUser.email}) has not verified their email yet.`
      );
      process.exit(1);
    }

    const [existingProfile] = await db
      .select()
      .from(schema.profiles)
      .where(eq(schema.profiles.authUserId, authUserId))
      .limit(1);

    if (existingProfile) {
      const [updated] = await db
        .update(schema.profiles)
        .set({
          role: "admin",
          status: "active",
          updatedAt: new Date(),
        })
        .where(eq(schema.profiles.id, existingProfile.id))
        .returning();

      // Mirror role into neon_auth."user" if role column is present
      await pool
        .query(`UPDATE neon_auth."user" SET role = 'admin' WHERE id = $1`, [
          authUserId,
        ])
        .catch(() => {});

      console.log(
        `Promoted existing profile (${updated.username}) for auth user ${authUserId} to active admin.`
      );
    } else {
      const baseUsername =
        args.username?.trim() ||
        `admin_${authUserId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8)}`;
      const fullName =
        args["full-name"]?.trim() || authUser.name?.trim() || "CNPassengers Admin";
      const phoneCode = args["phone-code"]?.trim() || "+86";
      const phoneNumber = args["phone-number"]?.trim() || "00000000000";
      const phoneE164 = `${phoneCode}${phoneNumber}`;
      const wechatId = args["wechat-id"]?.trim() || "cnpassengers_admin";

      const [created] = await db
        .insert(schema.profiles)
        .values({
          authUserId,
          email: authUser.email,
          username: baseUsername,
          fullName,
          phoneCode,
          phoneNumber,
          phoneE164,
          whatsappSameAsPhone: true,
          whatsappCode: phoneCode,
          whatsappNumber: phoneNumber,
          whatsappE164: phoneE164,
          wechatId,
          role: "admin",
          status: "active",
        })
        .returning();

      await pool
        .query(`UPDATE neon_auth."user" SET role = 'admin' WHERE id = $1`, [
          authUserId,
        ])
        .catch(() => {});

      console.log(
        `Created active admin profile (${created.username}) for auth user ${authUserId}.`
      );
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to grant admin role:", err);
  process.exit(1);
});
