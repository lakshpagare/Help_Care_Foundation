import type { Metadata } from "next";
import { BadgeCheck, Download, FileText } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getImpact, getPageContent, getProjects } from "@/services/public-data";
import { PageHero } from "@/components/public/PageHero";
import { SectionHeading } from "@/components/public/SectionHeading";
import { ImpactCounter } from "@/components/public/ImpactCounter";
import { ProjectCard } from "@/components/public/ProjectCard";
import { BarChart } from "@/components/ui/BarChart";
import { buildStats } from "@/features/public/impact-stats";
import { cmsText } from "@/lib/cms";
import { pageMeta } from "@/lib/seo";
import { toRupees } from "@/lib/money";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/impact", title: d.impact.title, description: d.impact.subtitle });
}

export default async function ImpactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, impact, page, completed] = await Promise.all([getDictionary(locale), getImpact(), getPageContent("impact"), getProjects({ status: "completed", limit: 3 })]);
  const t = dict.impact;
  const { stats, isDemo } = buildStats(impact, dict, locale, 12);
  const s = page?.sections;

  return (
    <>
      <PageHero title={cmsText(s, "intro", "title", locale, t.title)} subtitle={cmsText(s, "intro", "body", locale, t.subtitle)} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />

      <section className="py-16 sm:py-20">
        <div className="container-x">
          {stats.length ? (
            <>
              <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((st) => <div key={st.label} className="bg-white p-8"><ImpactCounter value={st.value} label={st.label} demo={st.demo ? dict.common.demo : undefined} /></div>)}
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted">
                {isDemo ? <span className="text-amber-700">{dict.common.demoNotice}</span> : <><BadgeCheck className="h-4 w-4 text-leaf" />{t.subtitle}</>}
              </p>
            </>
          ) : (
            <div className="card flex flex-col items-center gap-4 p-12 text-center"><BadgeCheck className="h-10 w-10 text-leaf" /><p className="max-w-md text-muted">{t.pending}</p></div>
          )}
        </div>
      </section>

      {impact.yearly.length > 0 && (
        <section className="bg-cream py-16 sm:py-20">
          <div className="container-x">
            <SectionHeading align="left" title={t.yearly} />
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-6"><h3 className="mb-4 font-semibold text-forest">{t.donationsChart}</h3><BarChart data={impact.yearly.map((y) => ({ label: String(y.year), value: toRupees(y.donations) }))} format={(n) => "₹" + n.toLocaleString("en-IN")} /></div>
              <div className="card p-6"><h3 className="mb-4 font-semibold text-forest">{t.assistanceChart}</h3><BarChart color="#D6AE53" data={impact.yearly.map((y) => ({ label: String(y.year), value: y.assistance }))} /></div>
            </div>
            <div className="card mt-6 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-forest text-white"><tr><th className="px-5 py-3">Year</th><th className="px-5 py-3">{t.donors}</th><th className="px-5 py-3">{t.assistanceCompleted}</th><th className="px-5 py-3">{t.projectsCompleted}</th></tr></thead>
                <tbody>{impact.yearly.map((y) => <tr key={y.year} className="border-t border-line"><td className="px-5 py-3 font-semibold">{y.year}</td><td className="px-5 py-3">₹{toRupees(y.donations).toLocaleString("en-IN")}</td><td className="px-5 py-3">{y.assistance}</td><td className="px-5 py-3">{y.projectsCompleted}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {completed.items.length > 0 && (
        <section className="py-16 sm:py-20">
          <div className="container-x">
            <SectionHeading align="left" title={t.achievements} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{completed.items.map((p) => <ProjectCard key={p._id} p={p} locale={locale} dict={dict} />)}</div>
          </div>
        </section>
      )}

      <section className="bg-forest-900 py-16 text-white sm:py-20">
        <div className="container-x">
          <SectionHeading align="left" title={t.reports} light />
          {impact.annualReports.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {impact.annualReports.sort((a, b) => b.year - a.year).map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 transition hover:bg-white/10">
                    <FileText className="h-10 w-10 shrink-0 text-gold" strokeWidth={1.5} />
                    <span className="flex-1"><span className="block font-semibold">{lt(r.title, locale) || `Annual Report ${r.year}`}</span><span className="text-sm text-white/60">{r.year}</span></span>
                    <Download className="h-5 w-5 text-white/60" />
                  </a>
                </li>
              ))}
            </ul>
          ) : <p className="text-white/70">{t.noReports}</p>}
        </div>
      </section>
    </>
  );
}
