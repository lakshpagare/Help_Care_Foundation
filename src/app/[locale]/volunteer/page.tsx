import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategories } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { VolunteerForm } from "@/components/public/forms/VolunteerForm";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/volunteer", title: d.volunteer.title, description: d.volunteer.subtitle });
}

export default async function VolunteerPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, cats] = await Promise.all([getDictionary(locale), getCategories()]);
  const t = dict.volunteer;
  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-12 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-3">
          <aside className="order-2 lg:order-1">
            <div className="rounded-[var(--radius-card)] bg-forest p-7 text-white lg:sticky lg:top-28">
              <h2 className="font-display text-2xl font-semibold">{dict.home.volunteerTitle}</h2>
              <ul className="mt-6 space-y-4">{t.benefits.map((b) => <li key={b} className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-gold" />{b}</li>)}</ul>
            </div>
          </aside>
          <div className="card order-1 p-5 sm:p-8 lg:order-2 lg:col-span-2"><VolunteerForm interestOptions={cats.map((c) => lt(c.name, locale))} /></div>
        </div>
      </section>
    </>
  );
}
