import { asc, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { countries, type Country } from "@/db/schema";

export const HOME_COUNTRY_CODE = "CN";

export interface RouteValidationErrorDetail {
  message: string;
  fieldErrors: Record<string, string[]>;
}

export type PureRouteValidationResult =
  | {
      ok: true;
      from: Country;
      to: Country;
    }
  | {
      ok: false;
      error: string;
      fieldErrors: Record<string, string[]>;
    };

type DbExecutor = Parameters<Parameters<Database["transaction"]>[0]>[0] | Database;

export function resolveCountryFromCatalog(
  input: string,
  countriesList: Country[]
): Country | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  const byCode = countriesList.find((c) => c.code === upper);
  if (byCode) return byCode;

  const lower = trimmed.toLowerCase();
  const byName = countriesList.find((c) => c.name.toLowerCase() === lower);
  return byName ?? null;
}

export function validateRouteAgainstCountries(params: {
  fromInput: string;
  toInput: string;
  countriesList: Country[];
  fromField?: string;
  toField?: string;
}): PureRouteValidationResult {
  const fromField = params.fromField ?? "departureCountry";
  const toField = params.toField ?? "arrivalCountry";

  const enabledPartners = params.countriesList.filter(
    (c) => !c.isHome && c.code !== HOME_COUNTRY_CODE && c.enabled
  );

  if (enabledPartners.length === 0) {
    return {
      ok: false,
      error: "No international routes are available yet.",
      fieldErrors: {
        [toField]: ["No international partner countries are enabled yet."],
      },
    };
  }

  const from = resolveCountryFromCatalog(params.fromInput, params.countriesList);
  const to = resolveCountryFromCatalog(params.toInput, params.countriesList);

  if (!from) {
    return {
      ok: false,
      error: "Selected departure country is not supported.",
      fieldErrors: {
        [fromField]: ["Select a supported departure country."],
      },
    };
  }

  if (!from.enabled) {
    return {
      ok: false,
      error: `${from.name} (${from.code}) is currently disabled.`,
      fieldErrors: {
        [fromField]: [`${from.name} is currently disabled for new routes.`],
      },
    };
  }

  if (!to) {
    return {
      ok: false,
      error: "Selected arrival country is not supported.",
      fieldErrors: {
        [toField]: ["Select a supported arrival country."],
      },
    };
  }

  if (!to.enabled) {
    return {
      ok: false,
      error: `${to.name} (${to.code}) is currently disabled.`,
      fieldErrors: {
        [toField]: [`${to.name} is currently disabled for new routes.`],
      },
    };
  }

  if (from.code === to.code) {
    return {
      ok: false,
      error:
        "Departure and arrival countries cannot be the same. Exactly one endpoint must be China (CN).",
      fieldErrors: {
        [toField]: ["Arrival country must be different from departure country."],
      },
    };
  }

  const fromIsChina = from.code === HOME_COUNTRY_CODE;
  const toIsChina = to.code === HOME_COUNTRY_CODE;

  if (fromIsChina === toIsChina) {
    return {
      ok: false,
      error:
        "Every route must have China (CN) as either departure or arrival, and an enabled partner country on the other end.",
      fieldErrors: {
        [toField]: [
          fromIsChina
            ? "Arrival must be an enabled partner country when departing from China."
            : "Arrival must be China (CN) when departing from a partner country.",
        ],
      },
    };
  }

  return { ok: true, from, to };
}

export async function getManagedCountries(executor: DbExecutor): Promise<Country[]> {
  return executor
    .select()
    .from(countries)
    .orderBy(asc(countries.name));
}

export async function getActiveRouteCountries(database: Database): Promise<{
  home: { code: string; name: string };
  partners: Array<{ code: string; name: string }>;
}> {
  const rows = await database
    .select()
    .from(countries)
    .where(eq(countries.enabled, true))
    .orderBy(asc(countries.name));

  const homeRow = rows.find((c) => c.code === HOME_COUNTRY_CODE || c.isHome);
  const partners = rows
    .filter((c) => c.code !== HOME_COUNTRY_CODE && !c.isHome)
    .map((c) => ({ code: c.code, name: c.name }));

  return {
    home: {
      code: HOME_COUNTRY_CODE,
      name: homeRow?.name ?? "China",
    },
    partners,
  };
}

export async function validateAndResolveRoute(params: {
  executor: DbExecutor;
  fromInput: string;
  toInput: string;
  fromField?: string;
  toField?: string;
}): Promise<PureRouteValidationResult> {
  const list = await getManagedCountries(params.executor);
  return validateRouteAgainstCountries({
    fromInput: params.fromInput,
    toInput: params.toInput,
    countriesList: list,
    fromField: params.fromField,
    toField: params.toField,
  });
}
