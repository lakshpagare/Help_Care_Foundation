import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategories, getEvents } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { EventCard } from "@/components/public/EventCard";
import { Pagination } from "@/components/public/Pagination";
import { pageMeta } from "@/lib/seo";
import { cn, lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/events", title: d.events.title, description: d.events.subtitle });
}

export default async function EventsPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const when = sp.when === "past" ? "past" : "upcoming";
  const category = sp.category;
  const page = Math.max(1, Number(sp.page) || 1);
  const [dict, cats, data] = await Promise.all([getDictionary(locale), getCategories(), getEvents({ when, category, page, limit: 9 })]);
  const t = dict.events;
  const base = `/${locale}/events`;
  const link = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ when, category, ...o }).filter(([, v]) => v) as [string, string][]);
    return `${base}?${u}`;
  };
  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-14 sm:py-20">
        <div className="container-x">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex w-fit rounded-full bg-cream p-1 ring-1 ring-line" role="tablist">
              {(["upcoming", "past"] as const).map((w) => (
                <Link key={w} role="tab" aria-selected={when === w} href={link({ when: w, page: undefined })} className={cn("rounded-full px-5 py-2 text-sm font-semibold", when === w ? "bg-white text-forest shadow-soft" : "text-muted")}>{w === "upcoming" ? t.upcoming : t.past}</Link>
              ))}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <Link href={link({ category: undefined, page: undefined })} className={cn("chip shrink-0", !category && "chip-active")}>{dict.common.all}</Link>
              {cats.map((c) => <Link key={c.slug} href={link({ category: c.slug, page: undefined })} className={cn("chip shrink-0", category === c.slug && "chip-active")}>{lt(c.name, locale)}</Link>)}
            </div>
          </div>
          {data.items.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((e) => <EventCard key={e._id} e={e} locale={locale} dict={dict} />)}</div>
          ) : <p className="rounded-2xl bg-cream p-12 text-center text-muted">{when === "upcoming" ? dict.home.noEvents : t.none}</p>}
          <Pagination page={data.page} pages={data.pages} basePath={base} params={{ when, category }} labels={dict.common} />
        </div>
      </section>
    </>
  );
}
