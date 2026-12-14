import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategories } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { SevaCard } from "@/components/public/SevaCard";
import { Reveal } from "@/components/ui/Reveal";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/seva", title: d.seva.title, description: d.seva.subtitle });
}

export default async function SevaPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, cats] = await Promise.all([getDictionary(locale), getCategories()]);
  return (
    <>
      <PageHero title={dict.seva.title} subtitle={dict.seva.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.seva.title }]} />
      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c, i) => <Reveal key={c.slug} delay={(i % 3) * 0.08}><SevaCard c={c} locale={locale} cta={dict.common.learnMore} /></Reveal>)}
        </div>
      </section>
    </>
  );
}
