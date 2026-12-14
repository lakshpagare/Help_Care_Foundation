import type { Metadata } from "next";
import { SITE, type Locale } from "@/config/site";

export function pageMeta({ locale, path, title, description, image }: { locale: Locale; path: string; title: string; description?: string; image?: string }): Metadata {
  const base = SITE.url.replace(/\/$/, "");
  const url = `${base}/${locale}${path}`;
  const img = image || `${base}/opengraph-image.png`;
  return {
    title,
    description,
    alternates: { canonical: url, languages: { en: `${base}/en${path}`, mr: `${base}/mr${path}`, "x-default": `${base}/en${path}` } },
    openGraph: { title, description, url, siteName: locale === "mr" ? SITE.nameMr : SITE.name, locale: locale === "mr" ? "mr_IN" : "en_IN", type: "website", images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [img] },
  };
}
