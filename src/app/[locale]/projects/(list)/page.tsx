import type { Metadata } from "next";
import { Search } from "lucide-react";
import Link from "next/link";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { PROJECT_STATUSES } from "@/config/site";
import { getCategories, getProjects } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { ProjectCard } from "@/components/public/ProjectCard";
import { Pagination } from "@/components/public/Pagination";
import { pageMeta } from "@/lib/seo";
import { cn, lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/projects", title: d.projects.title, description: d.projects.subtitle });
}

export default async function ProjectsPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const q = sp.q?.slice(0, 60);
  const category = sp.category;
  const status = sp.status;
  const page = Math.max(1, Number(sp.page) || 1);
  const [dict, cats, data] = await Promise.all([getDictionary(locale), getCategories(), getProjects({ q, category, status, page, limit: 9 })]);
  const t = dict.projects;
  const base = `/${locale}/projects`;
  const link = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams(Object.entries({ q, category, status, ...over }).filter(([, v]) => v) as [string, string][]);
    return `${base}${u.toString() ? `?${u}` : ""}`;
  };

  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-14 sm:py-20">
        <div className="container-x">
          <div className="card mb-10 space-y-5 p-4 sm:p-6">
            <form action={base} className="flex gap-2" role="search">
              {category && <input type="hidden" name="category" value={category} />}
              {status && <input type="hidden" name="status" value={status} />}
              <label htmlFor="q" className="sr-only">{dict.common.search}</label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input id="q" name="q" defaultValue={q} placeholder={t.searchPlaceholder} className="input pl-11" />
              </div>
              <button className="btn-primary px-5">{dict.common.search}</button>
            </form>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label={dict.common.category}>
              <Link href={link({ category: undefined, page: undefined })} className={cn("chip shrink-0", !category && "chip-active")}>{t.allCategories}</Link>
              {cats.map((c) => <Link key={c.slug} href={link({ category: c.slug, page: undefined })} className={cn("chip shrink-0", category === c.slug && "chip-active")}>{lt(c.name, locale)}</Link>)}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1" aria-label={dict.common.status}>
              <Link href={link({ status: undefined, page: undefined })} className={cn("chip shrink-0", !status && "chip-active")}>{t.allStatuses}</Link>
              {PROJECT_STATUSES.map((s) => <Link key={s} href={link({ status: s, page: undefined })} className={cn("chip shrink-0", status === s && "chip-active")}>{dict.status[s]}</Link>)}
            </div>
          </div>

          {data.items.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((p) => <ProjectCard key={p._id} p={p} locale={locale} dict={dict} />)}</div>
          ) : <p className="rounded-2xl bg-cream p-12 text-center text-muted">{t.none}</p>}
          <Pagination page={data.page} pages={data.pages} basePath={base} params={{ q, category, status }} labels={dict.common} />
        </div>
      </section>
    </>
  );
}
