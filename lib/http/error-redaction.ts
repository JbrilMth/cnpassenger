import { getAdminPathSegment } from "@/lib/config/admin-path";
import { jsonError } from "@/lib/http/responses";

const SENSITIVE_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  {
    pattern: /postgres(?:ql)?:\/\/[^\s"'`]+/gi,
    replacement: "[REDACTED_DB_URL]",
  },
  {
    pattern: /\bnpg_[a-zA-Z0-9_-]+/g,
    replacement: "[REDACTED_DB_CREDENTIAL]",
  },
  {
    pattern: /\bBearer\s+[a-zA-Z0-9._~+/=-]+/gi,
    replacement: "Bearer [REDACTED_TOKEN]",
  },
  {
    pattern:
      /(?:__Secure-neon-auth|neon-auth)[^;\s,"']*=[^;\s,"']+/gi,
    replacement: "[REDACTED_AUTH_COOKIE]",
  },
  {
    pattern:
      /(?:password|secret|token|authorization|cookie)\s*[:=]\s*[^\s,;}"']+/gi,
    replacement: "[REDACTED_SECRET]",
  },
];

/**
 * Scrubs database URLs, secrets, tokens, auth cookies, and the configured
 * private admin path segment from any server-side log line.
 */
export function redactSensitiveText(
  input: string,
  env: Record<string, string | undefined> = process.env
): string {
  let output = input;

  const exactSecrets = [
    env.DATABASE_URL,
    env.DATABASE_URL_POOLED,
    env.NEON_AUTH_COOKIE_SECRET,
    getAdminPathSegment(env),
  ].filter((v): v is string => Boolean(v && v.length >= 8));

  for (const secret of exactSecrets) {
    if (output.includes(secret)) {
      output = output.split(secret).join("[REDACTED]");
    }
  }

  for (const { pattern, replacement } of SENSITIVE_PATTERNS) {
    output = output.replace(pattern, replacement);
  }

  return output;
}

export function logSafeServerError(context: string, err: unknown): void {
  const name = err instanceof Error ? err.name : "Error";
  const rawMessage = err instanceof Error ? err.message : String(err);
  const safeMessage = redactSensitiveText(rawMessage).slice(0, 300);
  console.error(`[CNPassengers:${context}] ${name}: ${safeMessage}`);
}

export function handleUnexpectedApiError(context: string, err: unknown) {
  logSafeServerError(context, err);
  return jsonError("An unexpected server error occurred. Please try again.", 500);
}
