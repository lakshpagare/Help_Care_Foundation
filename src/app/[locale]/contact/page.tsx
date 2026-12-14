import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { getSettings } from "@/services/settings";
import { PageHero } from "@/components/public/PageHero";
import { ContactForm } from "@/components/public/forms/ContactForm";
import { pageMeta } from "@/lib/seo";
import { lt } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = await getDictionary(locale);
  return pageMeta({ locale, path: "/contact", title: d.contact.title, description: d.contact.subtitle });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const [dict, s] = await Promise.all([getDictionary(locale), getSettings()]);
  const t = dict.contact;
  const pending = dict.common.toBeConfigured;
  const items = [
    { Icon: MapPin, label: t.address, value: lt(s.contact.address, locale) },
    { Icon: Phone, label: t.phone, value: s.contact.phone, href: s.contact.phone ? `tel:${s.contact.phone.replace(/\s/g, "")}` : undefined },
    { Icon: Mail, label: t.email, value: s.contact.email, href: s.contact.email ? `mailto:${s.contact.email}` : undefined },
    { Icon: Clock, label: t.hours, value: lt(s.contact.officeHours, locale) },
  ];
  return (
    <>
      <PageHero title={t.title} subtitle={t.subtitle} crumbs={[{ label: dict.common.home, href: `/${locale}` }, { label: t.title }]} />
      <section className="py-12 sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            {items.map(({ Icon, label, value, href }) => (
              <div key={label} className="card flex gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-leaf-50 text-leaf"><Icon className="h-5 w-5" /></span>
                <div className="min-w-0"><p className="text-sm text-muted">{label}</p>{value ? (href ? <a href={href} className="break-words font-medium text-forest hover:underline">{value}</a> : <p className="font-medium">{value}</p>) : <p className="text-muted/80">{pending}</p>}</div>
              </div>
            ))}
            {s.contact.whatsapp && (
              <a href={`https://wa.me/${s.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1eb457]"><MessageCircle className="h-5 w-5" />{t.whatsapp}</a>
            )}
          </div>
          <div className="card p-5 sm:p-8 lg:col-span-3">
            <h2 className="h-display mb-6 text-2xl">{t.formTitle}</h2>
            <ContactForm />
          </div>
        </div>
        <div className="container-x mt-10">
          {s.contact.mapEmbedUrl ? (
            <iframe title={t.address} src={s.contact.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded-[var(--radius-card)] border-0 shadow-soft sm:h-96" />
          ) : (
            <div className="grid h-48 place-items-center rounded-[var(--radius-card)] bg-cream text-center text-muted ring-1 ring-line"><span className="flex items-center gap-2"><MapPin className="h-5 w-5 text-gold-600" />{t.mapPending}</span></div>
          )}
        </div>
      </section>
    </>
  );
}
