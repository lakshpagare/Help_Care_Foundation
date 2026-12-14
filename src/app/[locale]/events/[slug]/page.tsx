import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getGallery, getPublicEvent } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { DemoBadge } from "@/components/public/DemoBadge";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { EventRegistrationForm } from "@/components/public/forms/EventRegistrationForm";
import { Markdown } from "@/lib/markdown";
import { fillText } from "@/lib/text";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const e = await getPublicEvent(slug);
  if (!e) return {};
  return pageMeta({ locale, path: `/events/${slug}`, title: lt(e.title, locale), description: lt(e.description, locale).slice(0, 160), image: e.coverImage });
}

export default async function EventDetail({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  const e = await getPublicEvent(slug);
  if (!e) notFound();
  const [dict, gallery] = await Promise.all([getDictionary(locale), getGallery({ event: e._id, limit: 12 })]);
  const t = dict.events;
  const title = lt(e.title, locale);
  const loc = locale === "mr" ? "mr-IN" : "en-IN";
  const start = new Date(e.startAt);
  const isPast = start < new Date();
  const seatsLeft = e.capacity > 0 ? Math.max(0, e.capacity - e.registrationCount) : null;
  const canRegister = e.registrationOpen && e.status === "scheduled" && !isPast && seatsLeft !== 0;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Event", name: title, startDate: e.startAt, ...(e.endAt ? { endDate: e.endAt } : {}),
    eventStatus: e.status === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    location: { "@type": "Place", name: e.location || "" }, ...(e.coverImage ? { image: [e.coverImage] } : {}),
  };

  return (
    <>
      <PageHero title={title} image={e.coverImage} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title, href: `/${locale}/events` }, { label: title }]}>
        {e.isDemo && <DemoBadge label={dict.common.demo} className="mt-4" />}
      </PageHero>
      <section className="py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <article className="lg:col-span-2">
            <h2 className="h-display mb-4 text-2xl">{t.details}</h2>
            <Markdown text={lt(e.description, locale)} />
            {e.project && <p className="mt-8 text-sm text-muted">{dict.nav.projects}: <Link className="font-semibold text-leaf underline" href={`/${locale}/projects/${e.project.slug}`}>{lt(e.project.title, locale)}</Link></p>}
          </article>
          <aside className="space-y-6">
            <div className="card p-6">
              <dl className="space-y-3 text-sm">
                <div className="flex gap-3"><CalendarDays className="h-5 w-5 text-leaf" /><dd>{start.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</dd></div>
                <div className="flex gap-3"><Clock className="h-5 w-5 text-leaf" /><dd>{start.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" })}{e.endAt && ` – ${new Date(e.endAt).toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" })}`}</dd></div>
                {e.location && <div className="flex gap-3"><MapPin className="h-5 w-5 text-leaf" /><dd>{e.location}</dd></div>}
                {seatsLeft !== null && <div className="flex gap-3"><Users className="h-5 w-5 text-leaf" /><dd>{fillText(t.seatsLeft, { n: seatsLeft })}</dd></div>}
              </dl>
            </div>
            <div className="card p-6">
              <h2 className="mb-4 font-display text-xl font-semibold text-forest">{t.register}</h2>
              {canRegister ? <EventRegistrationForm eventId={e._id} /> : <p className="rounded-xl bg-cream p-4 text-sm text-muted">{seatsLeft === 0 ? t.full : t.closed}</p>}
            </div>
          </aside>
        </div>
      </section>
      {gallery.items.length > 0 && <section className="bg-cream py-16"><div className="container-x"><GalleryGrid items={gallery.items} locale={locale} demoLabel={dict.common.demo} /></div></section>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
