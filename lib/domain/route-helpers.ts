export interface RouteCountryOption {
  code: string;
  name: string;
}

export const HOME_COUNTRY: RouteCountryOption = { code: "CN", name: "China" };

export function computeArrivalOnDepartureChange(
  newDepartureCode: string,
  currentArrivalCode: string,
  partners: RouteCountryOption[]
): string {
  if (!newDepartureCode) return "";
  if (newDepartureCode === "CN") {
    const stillValidPartner = partners.some(
      (p) => p.code === currentArrivalCode
    );
    return stillValidPartner ? currentArrivalCode : "";
  }
  const isValidDeparturePartner = partners.some(
    (p) => p.code === newDepartureCode
  );
  return isValidDeparturePartner ? "CN" : "";
}

export function getArrivalCountryOptions(
  departureCode: string,
  home: RouteCountryOption,
  partners: RouteCountryOption[]
): RouteCountryOption[] {
  if (!departureCode) return [];
  if (departureCode === home.code) return partners;
  if (partners.some((p) => p.code === departureCode)) return [home];
  return [];
}

export function isValidRoutePair(
  fromCode: string,
  toCode: string,
  home: RouteCountryOption,
  partners: RouteCountryOption[]
): boolean {
  if (!fromCode || !toCode || fromCode === toCode) return false;
  if (fromCode === home.code) {
    return partners.some((p) => p.code === toCode);
  }
  if (toCode === home.code) {
    return partners.some((p) => p.code === fromCode);
  }
  return false;
}
