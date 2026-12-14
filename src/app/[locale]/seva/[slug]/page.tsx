import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, Heart, HandHeart } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategory, getGallery, getProjects } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { SectionHeading } from "@/components/public/SectionHeading";
import { ProjectCard } from "@/components/public/ProjectCard";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { SevaIcon } from "@/components/ui/Icon";
import { Markdown } from "@/lib/markdown";
import { fillText } from "@/lib/text";
import { formatINR } from "@/lib/money";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCategory(slug);
  if (!c) return {};
  return pageMeta({ locale, path: `/seva/${slug}`, title: lt(c.name, locale), description: lt(c.shortDescription, locale), image: c.coverImage });
}

export default async function SevaDetail({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const c = await getCategory(slug);
  if (!c) notFound();
  const [dict, projects, gallery] = await Promise.all([getDictionary(locale), getProjects({ category: slug, limit: 6 }), getGallery({ category: slug, limit: 8 })]);
  const name = lt(c.name, locale);
  const p = (x: string) => `/${locale}${x}`;
  const realProjects = projects.items.filter((x) => !x.isDemo);
  const totalRaised = realProjects.reduce((s, x) => s + x.amountReceived, 0);
  const beneficiaries = realProjects.reduce((s, x) => s + (x.beneficiaryCount || 0), 0);

  return (
    <>
      <PageHero title={name} subtitle={lt(c.shortDescription, locale)} image={c.coverImage} crumbs={[{ label: dict.common.home, href: p("") }, { label: dict.seva.title, href: p("/seva") }, { label: name }]}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={p(`/donate?purpose=${c.donationPurpose}`)} className="btn-gold"><Heart className="h-4 w-4" />{fillText(dict.seva.donateFor, { name })}</Link>
          <Link href={p("/volunteer")} className="btn-ghost-light"><HandHeart className="h-4 w-4" />{dict.seva.volunteerFor}</Link>
        </div>
      </PageHero>

      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2"><Markdown text={lt(c.description, locale)} /></div>
          <aside className="card h-fit p-7">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-forest text-gold"><SevaIcon name={c.icon} className="h-7 w-7" /></span>
            <h2 className="mt-5 font-display text-xl font-semibold text-forest">{dict.seva.activities}</h2>
            <ul className="mt-4 space-y-3">
              {(c.activities || []).map((a, i) => <li key={i} className="flex gap-3 text-[15px]"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-leaf" />{lt(a, locale)}</li>)}
            </ul>
          </aside>
        </div>
      </section>

      <section className="bg-cream py-16">
        <div className="container-x">
          <h2 className="h-display text-2xl">{dict.seva.impact}</h2>
          {realProjects.length ? (
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              {[[dict.nav.projects, String(realProjects.length)], [dict.projects.received, formatINR(totalRaised)], [dict.projects.beneficiaries, beneficiaries.toLocaleString("en-IN")]].map(([k, v]) => (
                <div key={k} className="card p-6"><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 font-display text-3xl font-semibold text-forest">{v}</dd></div>
              ))}
            </dl>
          ) : <p className="mt-4 text-muted">{dict.seva.impactPending}</p>}
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading align="left" title={dict.seva.relatedProjects} />
          {projects.items.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{projects.items.map((pr) => <ProjectCard key={pr._id} p={pr} locale={locale} dict={dict} />)}</div>
          ) : <p className="rounded-2xl bg-cream p-8 text-center text-muted">{dict.seva.noProjects}</p>}
        </div>
      </section>

      {gallery.items.length > 0 && (
        <section className="pb-24">
          <div className="container-x">
            <SectionHeading align="left" title={dict.seva.gallery} />
            <GalleryGrid items={gallery.items} locale={locale} demoLabel={dict.common.demo} />
          </div>
        </section>
      )}
    </>
  );
}
