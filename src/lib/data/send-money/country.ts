import countries from "@/assets/countries.json";

const COUNTRY_LIST = countries as { code: string; name: string }[];

/**
 * A country as the API wants it: the 2-letter code. The sender profile may give
 * the name ("Nigeria" → "NG"); unknown values are dropped rather than sent.
 */
export function toCountryCode(value: string | null | undefined): string {
  const v = value?.trim() ?? "";
  if (!v) return "";
  if (/^[A-Za-z]{2}$/.test(v)) return v.toUpperCase();
  const name = v.toLowerCase();
  return COUNTRY_LIST.find((c) => c.name.toLowerCase() === name)?.code ?? "";
}
