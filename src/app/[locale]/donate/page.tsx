import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCheck, FileCheck2, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/i18n";
import { DONATION_PURPOSES, type DonationPurpose, type Locale } from "@/config/site";
import { getSettings } from "@/services/settings";
import { getPageContent, getPublicProject } from "@/services/public-data";
import { features } from "@/lib/env";
import { PageHero } from "@/components/public/PageHero";
import { DonationForm } from "@/components/public/forms/DonationForm";
import { Media } from "@/components/ui/Media";
import { cmsImage, cmsText } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/donate", title: d.donate.title, description: d.donate.subtitle });
}

export default async function DonatePage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const [dict, settings, page] = await Promise.all([getDictionary(locale), getSettings(), getPageContent("donate")]);
  const project = sp.project && /^[a-f0-9]{24}$/.test(sp.project) ? await getPublicProject(sp.project) : null;
  const purpose = (DONATION_PURPOSES as readonly string[]).includes(sp.purpose ?? "") ? (sp.purpose as DonationPurpose) : "general";
  const mode = features.razorpay() ? "razorpay" : features.testPayments() ? "test" : "offline";
  const t = dict.donate;
  const s = page?.sections;

  return (
    <>
      <PageHero title={cmsText(s, "intro", "title", locale, t.title)} subtitle={cmsText(s, "intro", "body", locale, t.subtitle)} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-12 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-5">
          <div className="card p-5 sm:p-8 lg:col-span-3">
            <Suspense fallback={<div className="skeleton h-96" />}>
              <DonationForm
                mode={mode}
                monthlyEnabled={settings.donations.monthlyEnabled}
                minAmount={settings.donations.minAmountRupees}
                has80G={settings.legal.has80G && !!settings.legal.reg80GNumber}
                bank={settings.bank}
                initialPurpose={purpose}
                project={project ? { id: project._id, title: lt(project.title, locale) } : null}
                orgName={lt(settings.name, locale)}
              />
            </Suspense>
          </div>
          <aside className="space-y-6 lg:col-span-2">
            <Media src={cmsImage(s, "intro", "image")} alt={t.title} icon="HandHeart" className="hidden aspect-[4/3] lg:block" sizes="35vw" />
            <div className="rounded-[var(--radius-card)] bg-forest p-7 text-white">
              <h2 className="font-display text-2xl font-semibold">{t.why}</h2>
              <p className="mt-2 text-white/75">{t.whyBody}</p>
              <ul className="mt-6 space-y-4 text-sm">
                <li className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-gold" />{t.secure}</li>
                <li className="flex gap-3"><FileCheck2 className="h-5 w-5 shrink-0 text-gold" />{dict.about.defaultWhy[3].split("|")[1]}</li>
                <li className="flex gap-3"><BadgeCheck className="h-5 w-5 shrink-0 text-gold" />{settings.legal.has80G && settings.legal.reg80GNumber ? t.has80G : t.no80G}</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
