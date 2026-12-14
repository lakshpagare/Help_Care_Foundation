import { lt } from "./utils";

type Sections = Record<string, Record<string, unknown>> | undefined;

/** Read a CMS field with a dictionary fallback. */
export function cmsText(sections: Sections, section: string, field: string, locale: string, fallback = "") {
  const v = sections?.[section]?.[field] as { en?: string; mr?: string } | undefined;
  return lt(v, locale) || fallback;
}
export function cmsImage(sections: Sections, section: string, field: string) {
  const v = sections?.[section]?.[field];
  return typeof v === "string" && v ? v : null;
}
/** "a | b" lines → [[a, b], ...] */
export function cmsLines(sections: Sections, section: string, field: string, locale: string, fallback: string[] = []) {
  const raw = cmsText(sections, section, field, locale);
  const lines = raw ? raw.split("\n").map((l) => l.trim()).filter(Boolean) : fallback;
  return lines.map((l) => l.split("|").map((x) => x.trim()));
}
