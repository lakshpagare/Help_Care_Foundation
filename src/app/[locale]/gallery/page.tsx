import Link from "next/link";
import type { Metadata } from "next";
import { Images } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategories, getGallery } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { Pagination } from "@/components/public/Pagination";
import { pageMeta } from "@/lib/seo";
import { cn, lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/gallery", title: d.gallery.title, description: d.gallery.subtitle });
}

export default async function GalleryPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const type = sp.type === "image" || sp.type === "video" ? sp.type : undefined;
  const category = sp.category;
  const page = Math.max(1, Number(sp.page) || 1);
  const [dict, cats, data] = await Promise.all([getDictionary(locale), getCategories(), getGallery({ type, category, page, limit: 24, project: sp.project, event: sp.event })]);
  const t = dict.gallery;
  const base = `/${locale}/gallery`;
  const link = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ type, category, ...o }).filter(([, v]) => v) as [string, string][]);
    return `${base}${u.toString() ? `?${u}` : ""}`;
  };
  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-14 sm:py-20">
        <div className="container-x">
          <div className="mb-8 flex flex-col gap-3">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
              {[[undefined, dict.common.all], ["image", t.photos], ["video", t.videos]].map(([v, l]) => (
                <Link key={l} href={link({ type: v, page: undefined })} className={cn("chip shrink-0", type === v && "chip-active")}>{l}</Link>
              ))}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <Link href={link({ category: undefined, page: undefined })} className={cn("chip shrink-0", !category && "chip-active")}>{dict.projects.allCategories}</Link>
              {cats.map((c) => <Link key={c.slug} href={link({ category: c.slug, page: undefined })} className={cn("chip shrink-0", category === c.slug && "chip-active")}>{lt(c.name, locale)}</Link>)}
            </div>
          </div>
          {data.items.length ? <GalleryGrid items={data.items} locale={locale} demoLabel={dict.common.demo} /> : (
            <div className="grid place-items-center rounded-2xl bg-cream p-16 text-center"><Images className="h-10 w-10 text-gold-600" /><p className="mt-4 text-muted">{t.none}</p></div>
          )}
          <Pagination page={data.page} pages={data.pages} basePath={base} params={{ type, category }} labels={dict.common} />
        </div>
      </section>
    </>
  );
}
