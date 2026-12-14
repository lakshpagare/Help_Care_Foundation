import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Calendar, Heart, MapPin, Users } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getEvents, getGallery, getPublicProject } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { ProgressBar } from "@/components/public/ProgressBar";
import { DemoBadge } from "@/components/public/DemoBadge";
import { EventCard } from "@/components/public/EventCard";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { Markdown } from "@/lib/markdown";
import { formatINR } from "@/lib/money";
import { pageMeta } from "@/lib/seo";
import { formatDate, lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getPublicProject(slug);
  if (!p) return {};
  return pageMeta({ locale, path: `/projects/${slug}`, title: lt(p.title, locale), description: lt(p.summary, locale), image: p.coverImage });
}

export default async function ProjectDetail({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const pr = await getPublicProject(slug);
  if (!pr) notFound();
  const [dict, events, gallery] = await Promise.all([getDictionary(locale), getEvents({ project: pr._id, limit: 4 }), getGallery({ project: pr._id, limit: 12 })]);
  const t = dict.projects;
  const title = lt(pr.title, locale);
  const p = (x: string) => `/${locale}${x}`;
  const purpose = ({ education: "education", medical: "medical", "senior-citizen": "senior-citizen", "food-donation": "food", "jeev-daya": "jeev-daya" } as Record<string, string>)[pr.category?.slug ?? ""] ?? "general";
  const extraImages = (pr.images || []).filter(Boolean);

  return (
    <>
      <PageHero title={title} subtitle={lt(pr.summary, locale)} image={pr.coverImage} crumbs={[{ label: dict.common.home, href: p("") }, { label: t.title, href: p("/projects") }, { label: title }]}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-forest-900">{dict.status[pr.status as keyof typeof dict.status]}</span>
          {pr.category && <Link href={p(`/seva/${pr.category.slug}`)} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/20">{lt(pr.category.name, locale)}</Link>}
          {pr.isDemo && <DemoBadge label={dict.common.demo} />}
        </div>
      </PageHero>

      <section className="py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <article className="lg:col-span-2">
            {pr.isDemo && <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">{dict.common.demoNotice}</p>}
            <h2 className="h-display mb-4 text-2xl">{t.overview}</h2>
            <Markdown text={lt(pr.description, locale) || lt(pr.summary, locale)} />
            {lt(pr.beneficiaryInfo, locale) && (
              <div className="mt-8 rounded-2xl bg-leaf-50 p-6 ring-1 ring-leaf/15">
                <h3 className="flex items-center gap-2 font-semibold text-forest"><Users className="h-5 w-5" />{t.beneficiaries}</h3>
                <p className="mt-2 text-ink/80">{lt(pr.beneficiaryInfo, locale)}</p>
              </div>
            )}
            {extraImages.length > 0 && gallery.items.length === 0 && (
              <div className="mt-10">
                <h2 className="h-display mb-4 text-2xl">{t.gallery}</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {extraImages.map((src, i) => <div key={src} className="relative aspect-square overflow-hidden rounded-xl"><Image src={src} alt={`${title} ${i + 1}`} fill sizes="(min-width:640px) 22vw, 45vw" className="object-cover" /></div>)}
                </div>
              </div>
            )}
          </article>

          <aside className="space-y-6">
            <div className="card p-6 lg:sticky lg:top-28">
              {pr.fundingGoal > 0 && (
                <>
                  <p className="text-sm text-muted">{t.received}</p>
                  <p className="font-display text-3xl font-semibold text-forest">{formatINR(pr.amountReceived)}</p>
                  <p className="mb-3 text-sm text-muted">{t.goal}: {formatINR(pr.fundingGoal)}</p>
                  <ProgressBar value={pr.amountReceived} max={pr.fundingGoal} label={t.funded} />
                  <hr className="my-5 border-line" />
                </>
              )}
              <dl className="space-y-3 text-sm">
                {pr.location && <div className="flex gap-3"><MapPin className="h-4 w-4 text-leaf" /><dt className="sr-only">{dict.common.location}</dt><dd>{pr.location}</dd></div>}
                {pr.startDate && <div className="flex gap-3"><Calendar className="h-4 w-4 text-leaf" /><dt className="text-muted">{t.start}:</dt><dd>{formatDate(pr.startDate, locale)}</dd></div>}
                {pr.endDate && <div className="flex gap-3"><Calendar className="h-4 w-4 text-leaf" /><dt className="text-muted">{t.end}:</dt><dd>{formatDate(pr.endDate, locale)}</dd></div>}
                {(pr.beneficiaryCount ?? 0) > 0 && <div className="flex gap-3"><Users className="h-4 w-4 text-leaf" /><dt className="text-muted">{t.beneficiaries}:</dt><dd>{pr.beneficiaryCount?.toLocaleString("en-IN")}</dd></div>}
                <div className="flex gap-3"><span className="h-4 w-4" /><dt className="text-muted">{t.expenses}:</dt><dd>{formatINR(pr.expenses ?? 0)}</dd></div>
              </dl>
              {pr.status !== "completed" && <Link href={p(`/donate?purpose=${purpose}&project=${pr._id}`)} className="btn-primary mt-6 w-full"><Heart className="h-4 w-4 fill-gold text-gold" />{t.supportProject}</Link>}
            </div>
          </aside>
        </div>
      </section>

      {gallery.items.length > 0 && (
        <section className="bg-cream py-16"><div className="container-x"><h2 className="h-display mb-8 text-2xl">{t.gallery}</h2><GalleryGrid items={gallery.items} locale={locale} demoLabel={dict.common.demo} /></div></section>
      )}
      {events.items.length > 0 && (
        <section className="py-16"><div className="container-x"><h2 className="h-display mb-8 text-2xl">{t.relatedEvents}</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{events.items.map((e) => <EventCard key={e._id} e={e} locale={locale} dict={dict} />)}</div></div></section>
      )}
    </>
  );
}
