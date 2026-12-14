import clsx, { type ClassValue } from "clsx";

export const cn = (...c: ClassValue[]) => clsx(c);

export function slugify(s: string) {
  return s
    .toString()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ऀ-ॿ]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function formatDate(d: string | Date | undefined | null, locale = "en") {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "mr" ? "mr-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Pick the localized variant of a bilingual field: { en, mr } */
export function lt(v: { en?: string; mr?: string } | string | undefined | null, locale: string) {
  if (!v) return "";
  if (typeof v === "string") return v;
  return (locale === "mr" ? v.mr || v.en : v.en || v.mr) || "";
}
