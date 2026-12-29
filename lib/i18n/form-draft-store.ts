"use client";

/**
 * Ephemeral in-memory form draft preservation for EN <-> FR language switches.
 *
 * Privacy rules:
 * - While the visitor types, drafts live ONLY in JS module memory (zero localStorage,
 *   zero sessionStorage, zero cookies, zero URLs).
 * - Only at the exact click of the language switcher (which crosses EN/FR root layouts
 *   so `<html lang>` updates cleanly in SSR) is a short-lived one-shot transfer written
 *   to tab-scoped `sessionStorage` with a 15-second TTL.
 * - OTP codes are NEVER included in any draft payload.
 * - As soon as the target localized page mounts, `consumeFormDraft` reads and
 *   IMMEDIATELY deletes the transfer key so `sessionStorage` returns to empty.
 */

export type DraftFormId =
  | "homepage-exchange"
  | "currency-exchange"
  | "route-checker"
  | "auth-otp"
  | "onboarding";

const ONE_SHOT_TRANSFER_KEY = "__cnp_lang_switch_handoff_v1";
const TRANSFER_TTL_MS = 15_000;

const inMemoryDrafts = new Map<DraftFormId, unknown>();
const consumedHandoffCache = new Map<DraftFormId, unknown>();

function ingestOneShotStorageIntoRam(): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(ONE_SHOT_TRANSFER_KEY);
    if (!raw) return;
    // Always delete immediately so no form data lingers in sessionStorage
    window.sessionStorage.removeItem(ONE_SHOT_TRANSFER_KEY);

    const parsed = JSON.parse(raw) as {
      expiresAt?: number;
      entries?: Record<string, unknown>;
    } | null;

    if (
      !parsed ||
      typeof parsed.expiresAt !== "number" ||
      Date.now() > parsed.expiresAt ||
      !parsed.entries
    ) {
      return;
    }

    for (const [key, value] of Object.entries(parsed.entries)) {
      consumedHandoffCache.set(key as DraftFormId, value);
    }
  } catch {
    try {
      window.sessionStorage.removeItem(ONE_SHOT_TRANSFER_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

export function setFormDraft<T>(formId: DraftFormId, draft: T): void {
  inMemoryDrafts.set(formId, draft);
}

export function clearFormDraft(formId: DraftFormId): void {
  inMemoryDrafts.delete(formId);
  consumedHandoffCache.delete(formId);
}

/**
 * Called ONLY by LanguageSwitcher immediately prior to navigating to the other locale.
 */
export function flushDraftsForLocaleSwitch(): void {
  if (typeof window === "undefined") return;
  if (inMemoryDrafts.size === 0) {
    try {
      window.sessionStorage.removeItem(ONE_SHOT_TRANSFER_KEY);
    } catch {
      // Ignore storage access errors
    }
    return;
  }

  try {
    const entries: Record<string, unknown> = {};
    for (const [key, value] of inMemoryDrafts.entries()) {
      entries[key] = value;
    }
    window.sessionStorage.setItem(
      ONE_SHOT_TRANSFER_KEY,
      JSON.stringify({
        expiresAt: Date.now() + TRANSFER_TTL_MS,
        entries,
      })
    );
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Reads and immediately deletes the one-shot transfer key from sessionStorage.
 * Safe under React Strict Mode double-effects because the parsed payload is
 * cached in RAM for the current document mount only.
 */
export function consumeFormDraft<T>(formId: DraftFormId): T | null {
  ingestOneShotStorageIntoRam();

  if (consumedHandoffCache.has(formId)) {
    return consumedHandoffCache.get(formId) as T;
  }

  if (inMemoryDrafts.has(formId)) {
    return inMemoryDrafts.get(formId) as T;
  }

  return null;
}

/**
 * Marks a consumed handoff draft as applied so subsequent resets start clean.
 */
export function releaseConsumedFormDraft(formId: DraftFormId): void {
  consumedHandoffCache.delete(formId);
}

/**
 * Reads and immediately deletes the one-shot transfer key on mount, then invokes
 * `onHydrate` in a microtask callback so SSR hydration stays exact and React 19
 * effects remain free of synchronous cascading setState calls.
 */
export function hydrateFormDraftOnMount<T>(
  formId: DraftFormId,
  onHydrate: (draft: T) => void
): () => void {
  const draft = consumeFormDraft<T>(formId);
  if (!draft) {
    return () => {};
  }

  let cancelled = false;
  queueMicrotask(() => {
    if (!cancelled) {
      onHydrate(draft);
    }
  });

  return () => {
    cancelled = true;
  };
}

/**
 * Cleans up any expired or unused one-shot transfer key on non-form pages.
 */
export function clearUnusedLocaleSwitchHandoff(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ONE_SHOT_TRANSFER_KEY);
  } catch {
    // Ignore
  }
}
