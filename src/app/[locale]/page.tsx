import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarDays, Eye, HandHeart, Heart, Quote, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { type Locale } from "@/config/site";
import { getCategories, getEvents, getGallery, getImpact, getPageContent, getProjects } from "@/services/public-data";
import { getSettings } from "@/services/settings";
import { HeroSection } from "@/components/public/HeroSection";
import { SectionHeading } from "@/components/public/SectionHeading";
import { SevaCard } from "@/components/public/SevaCard";
import { ProjectCard } from "@/components/public/ProjectCard";
import { EventCard } from "@/components/public/EventCard";
import { ImpactCounter } from "@/components/public/ImpactCounter";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { Media } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { buildStats } from "@/features/public/impact-stats";
import { cmsImage, cmsLines, cmsText } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const [s, page] = await Promise.all([getSettings(), getPageContent("home")]);
  return pageMeta({ locale, path: "", title: lt(page?.seo?.title, locale) || lt(s.seo.title, locale), description: lt(page?.seo?.description, locale) || lt(s.seo.description, locale) });
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, cats, featured, events, gallery, impact, page] = await Promise.all([
    getDictionary(locale), getCategories(), getProjects({ featured: true, limit: 3 }), getEvents({ when: "upcoming", limit: 3 }),
    getGallery({ limit: 8 }), getImpact(), getPageContent("home"),
  ]);
  const projects = featured.items.length ? featured : await getProjects({ limit: 3 });
  const h = dict.home;
  const s = page?.sections;
  const p = (x: string) => `/${locale}${x}`;
  const { stats, isDemo } = buildStats(impact, dict, locale);
  const testimonials = cmsLines(s, "testimonials", "items", locale).filter((t) => t[0]);
  const sixCats = cats.filter((c) => c.slug !== "other-social-work").slice(0, 6);

  return (
    <>
      {/* 5–9 Hero */}
      <HeroSection
        eyebrow={cmsText(s, "hero", "eyebrow", locale, dict.home.heroEyebrow)}
        title={cmsText(s, "hero", "title", locale, h.heroTitle)}
        subtitle={cmsText(s, "hero", "subtitle", locale, h.heroSubtitle)}
        image={cmsImage(s, "hero", "image")}
        secondary={{ href: p("/seva"), label: dict.common.exploreWork }}
        primary={{ href: p("/donate"), label: dict.common.donateNow }}
        badges={sixCats.slice(0, 4).map((c) => lt(c.name, locale))}
      />

      {/* 10 Impact statistics strip */}
      <section aria-label={h.impactTitle} className="relative z-10 -mt-12 sm:-mt-16">
        <div className="container-x">
          <div className="card grid gap-8 px-6 py-8 sm:grid-cols-2 sm:px-10 lg:grid-cols-4 lg:py-10">
            {stats.length ? (
              stats.map((st) => <ImpactCounter key={st.label} value={st.value} label={st.label} demo={st.demo ? dict.common.demo : undefined} />)
            ) : (
              <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-leaf-50 text-leaf"><BadgeCheck className="h-6 w-6" /></span>
                <p className="text-muted">{h.impactPending}</p>
              </div>
            )}
          </div>
          {isDemo && <p className="mt-3 text-center text-xs text-amber-700">{dict.common.demoNotice}</p>}
        </div>
      </section>

      {/* 11 Our Seva */}
      <section className="py-20 sm:py-28">
        <div className="container-x">
          <SectionHeading eyebrow={h.sevaEyebrow} title={h.sevaTitle} subtitle={h.sevaSubtitle} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sixCats.map((c, i) => (
              <Reveal key={c.slug} delay={(i % 3) * 0.08}><SevaCard c={c} locale={locale} cta={dict.common.learnMore} /></Reveal>
            ))}
          </div>
          <div className="mt-10 text-center"><Link href={p("/seva")} className="btn-outline">{dict.common.viewAll}<ArrowRight className="h-4 w-4" /></Link></div>
        </div>
      </section>

      {/* 12 About */}
      <section className="bg-cream py-20 sm:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal className="relative">
            <Media src={cmsImage(s, "about", "image")} alt={h.aboutTitle} icon="HeartHandshake" className="aspect-[4/5] shadow-lift sm:aspect-[5/4] lg:aspect-[4/5]" sizes="(min-width:1024px) 45vw, 100vw" />
            <div className="absolute -bottom-6 right-4 max-w-[260px] rounded-2xl bg-white p-5 shadow-lift ring-1 ring-line sm:right-8">
              <ShieldCheck className="h-7 w-7 text-leaf" />
              <p className="mt-2 text-sm font-medium text-ink">{dict.about.defaultWhy[1].split("|")[1]?.trim()}</p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <SectionHeading align="left" eyebrow={h.aboutEyebrow} title={cmsText(s, "about", "title", locale, h.aboutTitle)} />
            <p className="-mt-4 text-lg leading-relaxed text-ink/80">{cmsText(s, "about", "body", locale, h.aboutBody)}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {dict.about.defaultValues.slice(0, 4).map((v) => {
                const [title, desc] = v.split("|").map((x) => x.trim());
                return (
                  <li key={title} className="flex gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-gold"><Heart className="h-4 w-4" /></span>
                    <span><strong className="block text-forest">{title}</strong><span className="text-sm text-muted">{desc}</span></span>
                  </li>
                );
              })}
            </ul>
            <Link href={p("/about")} className="btn-primary mt-10">{dict.common.learnMore}<ArrowRight className="h-4 w-4" /></Link>
          </Reveal>
        </div>
      </section>

      {/* 13 Featured projects */}
      <section className="py-20 sm:py-28">
        <div className="container-x">
          <SectionHeading align="left" eyebrow={h.projectsEyebrow} title={h.projectsTitle} subtitle={h.projectsSubtitle}
            action={<Link href={p("/projects")} className="btn-outline shrink-0">{dict.common.viewAll}<ArrowRight className="h-4 w-4" /></Link>} />
          {projects.items.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projects.items.map((pr, i) => <Reveal key={pr._id} delay={i * 0.08}><ProjectCard p={pr} locale={locale} dict={dict} /></Reveal>)}
            </div>
          ) : <p className="rounded-2xl bg-cream p-8 text-center text-muted">{dict.seva.noProjects}</p>}
        </div>
      </section>

      {/* 14 Upcoming events + 15 Our Impact */}
      <section className="bg-cream py-20 sm:py-28">
        <div className="container-x grid gap-14 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <SectionHeading align="left" eyebrow={h.eventsEyebrow} title={h.eventsTitle} />
            {events.items.length ? (
              <div className="grid gap-4">
                {events.items.map((e) => <EventCard key={e._id} e={e} locale={locale} dict={dict} compact />)}
                <Link href={p("/events")} className="mt-2 inline-flex items-center gap-2 font-semibold text-leaf">{dict.common.viewAll}<ArrowRight className="h-4 w-4" /></Link>
              </div>
            ) : (
              <div className="card flex items-center gap-4 p-6"><CalendarDays className="h-8 w-8 text-gold-600" /><p className="text-muted">{h.noEvents}</p></div>
            )}
          </div>
          <div className="lg:col-span-2">
            <div className="relative h-full overflow-hidden rounded-[var(--radius-card)] bg-forest p-8 text-white sm:p-10">
              <div className="leaf-pattern absolute inset-0" aria-hidden="true" />
              <div className="relative">
                <span className="eyebrow text-gold"><span className="h-px w-6 bg-gold" />{h.impactEyebrow}</span>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-tight">{h.ourImpactTitle}</h2>
                <p className="mt-4 text-white/75">{h.ourImpactBody}</p>
                <ul className="mt-8 space-y-3 text-sm">
                  {[dict.impact.verified + " — " + dict.impact.subtitle, dict.donate.whyBody].map((x) => (
                    <li key={x} className="flex gap-3"><Eye className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{x}</li>
                  ))}
                </ul>
                <Link href={p("/impact")} className="btn-gold mt-10">{dict.nav.impact}<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 16 Volunteer CTA */}
      <section className="relative isolate overflow-hidden py-24 sm:py-32">
        <Media src={cmsImage(s, "volunteerCta", "image")} alt="" icon="Users" tone="leaf" rounded={false} bare sizes="100vw" className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-forest-900/75" />
        <div className="container-x text-center">
          <Reveal>
            <HandHeart className="mx-auto h-12 w-12 text-gold" strokeWidth={1.5} />
            <h2 className="mx-auto mt-6 max-w-3xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">{cmsText(s, "volunteerCta", "title", locale, h.volunteerTitle)}</h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-white/80">{cmsText(s, "volunteerCta", "body", locale, h.volunteerBody)}</p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={p("/volunteer")} className="btn-gold min-h-14 px-8 text-base">{dict.common.joinUs}</Link>
              <Link href={p("/request-help")} className="btn-ghost-light min-h-14 px-8 text-base">{dict.nav.requestHelp}</Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 18 Testimonials — only when real testimonials are configured */}
      {testimonials.length > 0 && (
        <section className="py-20 sm:py-28">
          <div className="container-x">
            <SectionHeading title={h.testimonialsTitle} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 6).map(([quote, name, role], i) => (
                <figure key={i} className="card p-7">
                  <Quote className="h-8 w-8 text-gold" />
                  <blockquote className="mt-4 text-lg leading-relaxed text-ink/85">{quote}</blockquote>
                  {name && <figcaption className="mt-6 text-sm"><strong className="text-forest">{name}</strong>{role && <span className="text-muted"> · {role}</span>}</figcaption>}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 19 Latest gallery */}
      {gallery.items.length > 0 && (
        <section className={testimonials.length ? "bg-cream py-20 sm:py-28" : "py-20 sm:py-28"}>
          <div className="container-x">
            <SectionHeading align="left" eyebrow={h.galleryEyebrow} title={h.galleryTitle}
              action={<Link href={p("/gallery")} className="btn-outline shrink-0">{dict.common.viewAll}<ArrowRight className="h-4 w-4" /></Link>} />
            <GalleryGrid items={gallery.items} locale={locale} demoLabel={dict.common.demo} />
          </div>
        </section>
      )}

      {/* 17 Donation CTA */}
      <section className="py-20 sm:py-28">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-gold-100 via-cream to-white p-8 ring-1 ring-gold/30 sm:p-14">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold/20 blur-3xl" aria-hidden="true" />
            <div className="relative grid items-center gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <h2 className="h-display text-3xl leading-tight sm:text-4xl">{cmsText(s, "donateCta", "title", locale, h.donateTitle)}</h2>
                <p className="mt-4 max-w-xl text-lg text-ink/75">{cmsText(s, "donateCta", "body", locale, h.donateBody)}</p>
              </div>
              <div className="flex flex-col gap-3 lg:items-end">
                <Link href={p("/donate")} className="btn-primary min-h-14 px-10 text-base"><Heart className="h-5 w-5 fill-gold text-gold" />{dict.common.donateNow}</Link>
                <span className="text-sm text-muted">{dict.donate.secure.split(".")[0]}.</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
