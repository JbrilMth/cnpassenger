import { createNeonAuth, type NeonAuth, type NeonAuthServerApiError } from "@neon/auth/next/server";

export interface NeonAuthAdminApi {
  createUser(input: {
    email: string;
    name: string;
    password: string;
    role?: "user" | "admin";
    data?: Record<string, unknown>;
  }): Promise<
    | { data: { user: { id: string; email: string; name: string } }; error: null }
    | { data: null; error: NeonAuthServerApiError }
  >;
  updateUser(input: {
    userId: string;
    data: Record<string, unknown>;
  }): Promise<
    | { data: { user: { id: string } }; error: null }
    | { data: null; error: NeonAuthServerApiError }
  >;
  setRole(input: {
    userId: string;
    role: "user" | "admin";
  }): Promise<{ data: unknown; error: NeonAuthServerApiError | null }>;
  banUser(input: {
    userId: string;
    banReason?: string;
    banExpiresIn?: number;
  }): Promise<{ data: unknown; error: NeonAuthServerApiError | null }>;
  unbanUser(input: {
    userId: string;
  }): Promise<{ data: unknown; error: NeonAuthServerApiError | null }>;
  revokeUserSessions(input: {
    userId: string;
  }): Promise<{ data: unknown; error: NeonAuthServerApiError | null }>;
  removeUser(input: {
    userId: string;
  }): Promise<{ data: unknown; error: NeonAuthServerApiError | null }>;
}

export interface NeonAuthEmailOtpApi {
  sendVerificationOtp(input: {
    email: string;
    type: "sign-in" | "email-verification" | "forget-password";
  }): Promise<
    | { data: { success: boolean }; error: null }
    | { data: null; error: NeonAuthServerApiError }
  >;
}

export type TypedNeonAuth = Omit<NeonAuth, "admin" | "emailOtp"> & {
  admin: NeonAuthAdminApi;
  emailOtp: NeonAuthEmailOtpApi;
};

declare global {
  var __cnpassengersAuth: TypedNeonAuth | undefined;
}

export function isNeonAuthConfigured(): boolean {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  return Boolean(baseUrl && secret && secret.length >= 32);
}

export function getAuth(): TypedNeonAuth {
  if (globalThis.__cnpassengersAuth) {
    return globalThis.__cnpassengersAuth;
  }

  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();

  if (!baseUrl) {
    throw new Error(
      "NEON_AUTH_BASE_URL is not configured. Set it in .env.local."
    );
  }
  if (!secret || secret.length < 32) {
    throw new Error(
      "NEON_AUTH_COOKIE_SECRET must be set to at least 32 characters in .env.local."
    );
  }

  globalThis.__cnpassengersAuth = createNeonAuth({
    baseUrl,
    cookies: {
      secret,
      sameSite: "lax",
    },
  }) as unknown as TypedNeonAuth;

  return globalThis.__cnpassengersAuth;
}
