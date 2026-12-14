import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Compass, Eye, Flag, Quote, Sparkles } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getPageContent } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { SectionHeading } from "@/components/public/SectionHeading";
import { Media } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { cmsImage, cmsLines, cmsText } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { Markdown } from "@/lib/markdown";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/about", title: d.about.title, description: d.about.subtitle });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, page] = await Promise.all([getDictionary(locale), getPageContent("about")]);
  const a = dict.about;
  const s = page?.sections;
  const p = (x: string) => `/${locale}${x}`;
  const founderName = cmsText(s, "founder", "name", locale);
  const values = cmsLines(s, "values", "items", locale, a.defaultValues);
  const objectives = cmsLines(s, "objectives", "items", locale, a.defaultObjectives);
  const journey = cmsLines(s, "journey", "items", locale);
  const why = cmsLines(s, "why", "items", locale, a.defaultWhy);
  const story = cmsText(s, "story", "body", locale);

  return (
    <>
      <PageHero title={a.title} subtitle={a.subtitle} crumbs={[{ label: dict.common.home, href: p("") }, { label: a.title }]} image={cmsImage(s, "intro", "image")} />

      {/* Introduction */}
      <section className="py-20 sm:py-24">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow"><span className="h-px w-6 bg-current" />{a.introTitle}</span>
            <h2 className="h-display mt-3 text-3xl sm:text-4xl">{cmsText(s, "intro", "title", locale, dict.home.aboutTitle)}</h2>
            <Markdown text={cmsText(s, "intro", "body", locale, a.defaultIntro)} className="prose-hcf mt-6" />
          </Reveal>
          <Reveal delay={0.1}><Media src={cmsImage(s, "intro", "image")} alt={a.introTitle} icon="HeartHandshake" className="aspect-[4/3] shadow-lift" sizes="(min-width:1024px) 45vw, 100vw" /></Reveal>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="bg-forest py-20 text-white sm:py-24">
        <div className="container-x grid gap-6 md:grid-cols-2">
          {[{ Icon: Eye, title: a.visionTitle, body: cmsText(s, "vision", "vision", locale, a.defaultVision) }, { Icon: Compass, title: a.missionTitle, body: cmsText(s, "vision", "mission", locale, a.defaultMission) }].map(({ Icon, title, body }) => (
            <Reveal key={title}>
              <div className="h-full rounded-[var(--radius-card)] bg-white/5 p-8 ring-1 ring-white/10 sm:p-10">
                <Icon className="h-9 w-9 text-gold" strokeWidth={1.5} />
                <h2 className="mt-5 font-display text-2xl font-semibold">{title}</h2>
                <p className="mt-3 text-lg leading-relaxed text-white/80">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Founder */}
      <section className="py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow={a.founderTitle} title={founderName || a.founderTitle} />
          {founderName ? (
            <div className="grid items-start gap-10 lg:grid-cols-5">
              <Media src={cmsImage(s, "founder", "photo")} alt={founderName} icon="Users" className="aspect-[4/5] shadow-lift lg:col-span-2" sizes="(min-width:1024px) 35vw, 100vw" />
              <div className="lg:col-span-3">
                <p className="text-sm font-semibold uppercase tracking-wider text-gold-600">{cmsText(s, "founder", "role", locale)}</p>
                <Markdown text={cmsText(s, "founder", "bio", locale)} className="prose-hcf mt-4" />
                {cmsText(s, "founder", "message", locale) && (
                  <blockquote className="mt-8 rounded-2xl bg-cream p-7">
                    <Quote className="h-7 w-7 text-gold" />
                    <p className="mt-3 font-display text-xl leading-relaxed text-forest">{cmsText(s, "founder", "message", locale)}</p>
                  </blockquote>
                )}
              </div>
            </div>
          ) : (
            <p className="mx-auto max-w-xl rounded-2xl bg-cream p-8 text-center text-muted">{a.founderPending}</p>
          )}
        </div>
      </section>

      {/* Story */}
      {story && (
        <section className="bg-cream py-20 sm:py-24">
          <div className="container-x max-w-3xl">
            <SectionHeading title={a.storyTitle} />
            <Markdown text={story} />
          </div>
        </section>
      )}

      {/* Core values */}
      <section className={story ? "py-20 sm:py-24" : "bg-cream py-20 sm:py-24"}>
        <div className="container-x">
          <SectionHeading title={a.valuesTitle} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {values.map(([title, desc], i) => (
              <Reveal key={title} delay={i * 0.05}>
                <div className="card h-full p-6">
                  <Sparkles className="h-6 w-6 text-gold-600" />
                  <h3 className="mt-4 font-display text-lg font-semibold text-forest">{title}</h3>
                  {desc && <p className="mt-2 text-sm text-muted">{desc}</p>}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Objectives + Journey */}
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-14 lg:grid-cols-2">
          <div>
            <h2 className="h-display text-3xl">{a.objectivesTitle}</h2>
            <ul className="mt-8 space-y-4">
              {objectives.map(([o]) => (
                <li key={o} className="flex gap-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-leaf-50 text-leaf"><Check className="h-4 w-4" /></span><span className="text-lg text-ink/85">{o}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="h-display text-3xl">{a.journeyTitle}</h2>
            {journey.length ? (
              <ol className="relative mt-8 space-y-8 border-l-2 border-gold/40 pl-8">
                {journey.map(([year, text]) => (
                  <li key={year + text} className="relative">
                    <span className="absolute -left-[41px] top-1 grid h-5 w-5 place-items-center rounded-full bg-gold ring-4 ring-white"><Flag className="h-2.5 w-2.5 text-forest-900" /></span>
                    <span className="font-display text-xl font-semibold text-forest">{year}</span>
                    <p className="mt-1 text-muted">{text}</p>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-8 rounded-2xl bg-cream p-6 text-muted">{dict.common.toBeConfigured}</p>}
          </div>
        </div>
      </section>

      {/* Why choose us + CTA */}
      <section className="bg-forest-900 py-20 text-white sm:py-24">
        <div className="container-x">
          <SectionHeading title={a.whyTitle} light />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {why.map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <Check className="h-6 w-6 text-gold" />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-white/70">{desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 flex flex-col items-center gap-4 text-center">
            <h2 className="font-display text-3xl font-semibold">{a.ctaTitle}</h2>
            <p className="text-white/70">{a.ctaBody}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Link href={p("/donate")} className="btn-gold">{dict.common.donateNow}</Link>
              <Link href={p("/volunteer")} className="btn-ghost-light">{dict.common.joinUs}<ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
