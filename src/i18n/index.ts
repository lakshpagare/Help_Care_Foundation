import "server-only";
import { cache } from "react";
import en, { type Dictionary } from "./dictionaries/en";
import mr from "./dictionaries/mr";
import type { Locale } from "@/config/site";
import { getTranslationOverrides } from "@/services/public-data";

const base: Record<Locale, Dictionary> = { en, mr };

function setPath(obj: Record<string, unknown>, path: string, value: string) {
  const keys = path.split(".");
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof o[keys[i]] !== "object" || o[keys[i]] === null) return; // only override existing keys
    o = o[keys[i]] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1];
  if (typeof o[last] === "string" && value) o[last] = value;
}

/** Dictionary for a locale, with admin-managed overrides from the Translation collection. */
export const getDictionary = cache(async (locale: Locale): Promise<Dictionary> => {
  const dict = structuredClone(base[locale] ?? en);
  const overrides = await getTranslationOverrides();
  for (const o of overrides) setPath(dict as unknown as Record<string, unknown>, o.key, locale === "mr" ? o.mr : o.en);
  return dict;
});

export type { Dictionary };
