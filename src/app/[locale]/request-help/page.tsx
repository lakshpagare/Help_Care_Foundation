import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getCategories } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { HelpRequestForm } from "@/components/public/forms/HelpRequestForm";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/request-help", title: d.help.title, description: d.help.subtitle });
}

export default async function RequestHelpPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, cats] = await Promise.all([getDictionary(locale), getCategories()]);
  const t = dict.help;
  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-12 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-3">
          <div className="card p-5 sm:p-8 lg:col-span-2"><HelpRequestForm categories={cats.map((c) => ({ value: c.slug, label: lt(c.name, locale) }))} /></div>
          <aside>
            <div className="card p-7 lg:sticky lg:top-28">
              <h2 className="font-display text-xl font-semibold text-forest">{t.howItWorks}</h2>
              <ol className="mt-6 space-y-5">
                {t.steps.map((s, i) => (
                  <li key={s} className="flex gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-100 font-semibold text-forest">{i + 1}</span><span className="pt-1">{s}</span></li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
