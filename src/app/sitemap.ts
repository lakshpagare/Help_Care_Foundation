import type { MetadataRoute } from "next";
import { LOCALES, SITE } from "@/config/site";
import { safeQuery } from "@/lib/db";
import { Event, Project, SevaCategory } from "@/models";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.url.replace(/\/$/, "");
  const statics = ["", "/about", "/seva", "/projects", "/events", "/gallery", "/impact", "/donate", "/volunteer", "/request-help", "/contact"];
  const [projects, events, cats] = await Promise.all([
    safeQuery(() => Project.find({ published: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(), []),
    safeQuery(() => Event.find({ published: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(), []),
    safeQuery(() => SevaCategory.find({ active: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(), []),
  ]);
  const dynamic = [
    ...projects.map((p) => ({ path: `/projects/${p.slug}`, at: p.updatedAt })),
    ...events.map((e) => ({ path: `/events/${e.slug}`, at: e.updatedAt })),
    ...(cats.length ? cats.map((c) => ({ path: `/seva/${c.slug}`, at: c.updatedAt })) : ["education", "senior-citizen", "medical", "food-donation", "jeev-daya", "family-support", "other-social-work"].map((s) => ({ path: `/seva/${s}`, at: new Date() }))),
  ];
  return [...statics.map((path) => ({ path, at: new Date() })), ...dynamic].flatMap(({ path, at }) =>
    LOCALES.map((l) => ({
      url: `${base}/${l}${path}`,
      lastModified: at,
      alternates: { languages: Object.fromEntries(LOCALES.map((x) => [x, `${base}/${x}${path}`])) },
    })),
  );
}
